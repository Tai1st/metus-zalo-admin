"use client";

import { useState } from "react";
import { useApi } from "@/hooks/useApi";
import { Button, Modal, Notice, Table, TableEmpty, Td, Th, Thead, Tr } from "@/components/ui";
import { fmtTime } from "./shared";

type Visit = {
  at: string;
  device: string;
  os: string;
  source: string;
  country: string;
  bot?: boolean;
  headers?: string;
};
type Stats = { total: number; today: number; botTotal?: number; recent: Visit[] };

const prettyHeaders = (raw: string) => {
  try {
    return Object.entries(JSON.parse(raw) as Record<string, string>)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");
  } catch {
    return raw;
  }
};

/** Thống kê một link kèm header của từng lượt truy cập (chống gian lận). */
export function LinkStatsModal({ code, onClose }: { code: string; onClose: () => void }) {
  const [days, setDays] = useState(30);
  const { data, loading, error } = useApi<Stats>(
    `/api/short-links/links/stats?code=${encodeURIComponent(code)}&days=${days}`,
  );

  return (
    <Modal title={`Thống kê ${code}`} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {[7, 30, 90].map((d) => (
          <Button key={d} size="sm" variant={days === d ? undefined : "ghost"} onClick={() => setDays(d)}>
            {d} ngày
          </Button>
        ))}
        {data && (
          <span className="text-sm text-muted">
            Lượt bấm: {data.total} · Hôm nay: {data.today} · Lượt bot: {data.botTotal ?? "—"}
          </span>
        )}
      </div>
      {error && <Notice>{error}</Notice>}
      <Table minWidth={640}>
        <Thead>
          <Th>Thời gian</Th>
          <Th>Thiết bị</Th>
          <Th>Hệ điều hành</Th>
          <Th>Nguồn</Th>
          <Th>Quốc gia</Th>
          <Th>Header</Th>
        </Thead>
        <tbody>
          {(data?.recent ?? []).map((v, i) => (
            <Tr key={`${v.at}-${i}`}>
              <Td className="text-xs">
                {fmtTime(v.at)}
                {v.bot && <span className="ml-1 font-semibold">BOT</span>}
              </Td>
              <Td>{v.device}</Td>
              <Td>{v.os}</Td>
              <Td>{v.source}</Td>
              <Td>{v.country || "—"}</Td>
              <Td className="max-w-80 text-xs">
                {v.headers ? (
                  <details>
                    <summary className="cursor-pointer">Xem header</summary>
                    <pre className="mt-1 whitespace-pre-wrap break-all">{prettyHeaders(v.headers)}</pre>
                  </details>
                ) : (
                  "—"
                )}
              </Td>
            </Tr>
          ))}
          {!loading && (data?.recent ?? []).length === 0 && (
            <TableEmpty colSpan={6}>Chưa có lượt truy cập nào.</TableEmpty>
          )}
        </tbody>
      </Table>
      <p className="mt-3 text-xs text-muted">Hiển thị 50 lượt gần nhất. Dữ liệu giữ 90 ngày.</p>
    </Modal>
  );
}
