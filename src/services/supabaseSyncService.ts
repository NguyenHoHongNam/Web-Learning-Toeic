import type { TextOnlyBackupPayload } from '../types/toeic';
import { exportTextBackup, importTextBackup } from '../db/storage';

export interface SupabaseSyncConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseSyncCode: string;
}

const LAST_SYNC_TS_KEY = 'toeic_800_last_cloud_sync_at_v1';

export const SUPABASE_SETUP_SQL = `-- Chạy 1 lần trong Supabase Dashboard -> SQL Editor:
create table if not exists public.toeic_sync_vault (
  vault_id text primary key check (char_length(vault_id) >= 16 and char_length(vault_id) <= 128),
  payload jsonb not null,
  updated_at bigint not null
);

alter table public.toeic_sync_vault enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.toeic_sync_vault to anon, authenticated;

create policy "Vault owner can select own row"
  on public.toeic_sync_vault for select to anon, authenticated
  using (vault_id = nullif(coalesce((select current_setting('request.headers', true)), '{}')::jsonb ->> 'x-vault-id', ''));

create policy "Vault owner can insert own row"
  on public.toeic_sync_vault for insert to anon, authenticated
  with check (vault_id = nullif(coalesce((select current_setting('request.headers', true)), '{}')::jsonb ->> 'x-vault-id', ''));

create policy "Vault owner can update own row"
  on public.toeic_sync_vault for update to anon, authenticated
  using (vault_id = nullif(coalesce((select current_setting('request.headers', true)), '{}')::jsonb ->> 'x-vault-id', ''))
  with check (vault_id = nullif(coalesce((select current_setting('request.headers', true)), '{}')::jsonb ->> 'x-vault-id', ''));`;

export function getLastCloudSyncAt(): number | null {
  try {
    const raw = localStorage.getItem(LAST_SYNC_TS_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function setLastCloudSyncAt(ts: number): void {
  try {
    localStorage.setItem(LAST_SYNC_TS_KEY, String(ts));
  } catch {
    // ignore
  }
}

function normalizeUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

async function deriveVaultId(syncCode: string): Promise<string> {
  const cleaned = syncCode.trim();
  if (!cleaned) {
    throw new Error('Vui lòng nhập Mã đồng bộ cá nhân (tối thiểu 6 ký tự).');
  }
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`toeic-800-vault::${cleaned}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `v1_${hex.slice(0, 32)}`;
  }
  // Fallback deterministic hash if SubtleCrypto unavailable on non-HTTPS local IP
  let h = 2166136261;
  for (let i = 0; i < cleaned.length; i++) {
    h ^= cleaned.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `v1_fb_${(h >>> 0).toString(16)}_${cleaned.length}`;
}

function buildHeaders(anonKey: string, vaultId: string): Record<string, string> {
  const key = anonKey.trim();
  const headers: Record<string, string> = {
    apikey: key,
    'Content-Type': 'application/json',
    'x-vault-id': vaultId,
  };
  // Only attach Authorization Bearer for legacy JWT anon keys; modern sb_publishable_ keys use apikey header directly
  if (!key.startsWith('sb_')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

function validateConfig(cfg: SupabaseSyncConfig): { baseUrl: string; anonKey: string } {
  const baseUrl = normalizeUrl(cfg.supabaseUrl);
  const anonKey = cfg.supabaseAnonKey.trim();
  if (!/^https:\/\/.+\.supabase\.co$/i.test(baseUrl) && !/^https?:\/\/.+/i.test(baseUrl)) {
    throw new Error('Supabase Project URL chưa hợp lệ (VD: https://xyz.supabase.co).');
  }
  if (anonKey.length < 20) {
    throw new Error('Supabase Anon / Publishable Key chưa hợp lệ.');
  }
  if (cfg.supabaseSyncCode.trim().length < 6) {
    throw new Error('Mã đồng bộ cá nhân nên có tối thiểu 6 ký tự để bảo mật dữ liệu.');
  }
  return { baseUrl, anonKey };
}

export async function testSupabaseSyncConnection(
  cfg: SupabaseSyncConfig
): Promise<{ ok: boolean; message: string; hasRemoteData?: boolean; remoteUpdatedAt?: number }> {
  try {
    const { baseUrl, anonKey } = validateConfig(cfg);
    const vaultId = await deriveVaultId(cfg.supabaseSyncCode);

    const res = await fetch(
      `${baseUrl}/rest/v1/toeic_sync_vault?vault_id=eq.${encodeURIComponent(
        vaultId
      )}&select=vault_id,updated_at`,
      { headers: buildHeaders(anonKey, vaultId) }
    );

    if (!res.ok) {
      const errText = await res.text();
      if (res.status === 404 || errText.includes('toeic_sync_vault')) {
        return {
          ok: false,
          message:
            'Kết nối được Supabase nhưng chưa thấy bảng `toeic_sync_vault`. Hãy bấm "Copy SQL thiết lập" bên dưới và chạy 1 lần trong Supabase SQL Editor!',
        };
      }
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          message: 'Sai Supabase Anon Key hoặc chưa bật RLS policy cho bảng `toeic_sync_vault`.',
        };
      }
      return {
        ok: false,
        message: `Lỗi Supabase HTTP ${res.status}: ${errText.slice(0, 180)}`,
      };
    }

    const rows = (await res.json()) as { vault_id: string; updated_at: number }[];
    if (rows.length > 0) {
      return {
        ok: true,
        hasRemoteData: true,
        remoteUpdatedAt: rows[0].updated_at,
        message: `Kết nối Supabase thành công! Đã tìm thấy bản sao lưu trên mây (cập nhật lúc ${new Date(
          rows[0].updated_at
        ).toLocaleString('vi-VN')}).`,
      };
    }

    return {
      ok: true,
      hasRemoteData: false,
      message: 'Kết nối Supabase thành công! Sẵn sàng đẩy dữ liệu lần đầu lên đám mây.',
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Lỗi kết nối Supabase.',
    };
  }
}

export async function pushBackupToSupabase(
  cfg: SupabaseSyncConfig
): Promise<{ updatedAt: number; sizeKb: number }> {
  const { baseUrl, anonKey } = validateConfig(cfg);
  const vaultId = await deriveVaultId(cfg.supabaseSyncCode);
  const payload = await exportTextBackup();
  const now = Date.now();

  const bodyStr = JSON.stringify({
    vault_id: vaultId,
    payload,
    updated_at: now,
  });

  const res = await fetch(`${baseUrl}/rest/v1/toeic_sync_vault?on_conflict=vault_id`, {
    method: 'POST',
    headers: {
      ...buildHeaders(anonKey, vaultId),
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: bodyStr,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Không đẩy được lên Supabase (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  setLastCloudSyncAt(now);
  return {
    updatedAt: now,
    sizeKb: Math.max(1, Math.round(bodyStr.length / 1024)),
  };
}

export async function pullBackupFromSupabase(
  cfg: SupabaseSyncConfig
): Promise<{ updatedAt: number; payload: TextOnlyBackupPayload }> {
  const { baseUrl, anonKey } = validateConfig(cfg);
  const vaultId = await deriveVaultId(cfg.supabaseSyncCode);

  const res = await fetch(
    `${baseUrl}/rest/v1/toeic_sync_vault?vault_id=eq.${encodeURIComponent(
      vaultId
    )}&select=payload,updated_at`,
    { headers: buildHeaders(anonKey, vaultId) }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Không tải được từ Supabase (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  const rows = (await res.json()) as {
    payload: TextOnlyBackupPayload;
    updated_at: number;
  }[];

  if (!rows.length || !rows[0].payload) {
    throw new Error(
      'Chưa có bản dữ liệu nào trên Supabase cho Mã đồng bộ này. Hãy bấm "Đẩy lên Cloud" từ thiết bị chính trước!'
    );
  }

  await importTextBackup(rows[0].payload);
  setLastCloudSyncAt(rows[0].updated_at);
  return {
    updatedAt: rows[0].updated_at,
    payload: rows[0].payload,
  };
}
