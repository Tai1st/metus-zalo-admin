"use client";

import { useRef, useState } from "react";
import { apiSend, useApi } from "@/hooks/useApi";
import { Button, Card, PageHeader } from "@/components/ui";

const fmtSize = (n: number) => (n / 1048576).toFixed(2) + " MB";

type ExtensionInfo =
  | { available: false }
  | { available: true; name: string; size: number; updatedAt: string };

export default function ExtensionPage() {
  const { data, loading, error, reload } = useApi<ExtensionInfo>("/api/extension");
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [uploadError, setUploadError] = useState("");

  function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    setMsg("");
    setUploadError("");
    if (!file) return setUploadError("Chọn file .zip để tải lên");
    if (!/\.zip$/i.test(file.name)) return setUploadError("Chỉ nhận file .zip");

    const q = new URLSearchParams({ name: file.name });
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/extension/upload?${q}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.upload.onprogress = (ev) => ev.lengthComputable && setProgress(Math.round((ev.loaded / ev.total) * 100));
    xhr.onload = () => {
      setProgress(null);
      let body: { ok?: boolean; error?: string } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        /* nginx/Cloudflare có thể trả trang chữ khi lỗi */
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.ok) {
        setMsg("Đã tải lên thành công.");
        if (fileRef.current) fileRef.current.value = "";
        reload();
      } else {
        setUploadError(body.error || (xhr.status === 413 ? "File vượt giới hạn server" : `Tải lên thất bại (${xhr.status})`));
      }
    };
    xhr.onerror = () => {
      setProgress(null);
      setUploadError("Mất kết nối khi đang tải lên, vui lòng thử lại");
    };
    setProgress(0);
    xhr.send(file);
  }

  async function remove() {
    if (!confirm("Gỡ file extension? Khách sẽ không tải được nữa và file trên server sẽ bị xóa.")) return;
    try {
      await apiSend("/api/extension", "DELETE");
      reload();
    } catch (e) {
      setUploadError((e as Error).message);
    }
  }

  return (
    <div>
      <PageHeader title="Extension" subtitle="File tiện ích mở rộng trình duyệt (.zip) phát hành cho khách." />

      {loading && <p className="text-sm text-muted">Đang tải…</p>}
      {error && <p className="text-sm text-danger">{error}</p>}

      {!loading && (
        <Card className="max-w-xl space-y-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-semibold">File hiện đang phát hành</h2>
            {data?.available && (
              <button onClick={remove} className="shrink-0 text-xs text-danger hover:underline">
                Gỡ file
              </button>
            )}
          </div>

          {data?.available ? (
            <div className="rounded-lg bg-background p-3 text-xs leading-[1.8]">
              <b>{data.name}</b> · {fmtSize(data.size)}
              <br />
              <span className="text-muted">Cập nhật lúc {new Date(data.updatedAt).toLocaleString("vi-VN")}</span>
              <br />
              <span className="text-muted">
                Đường dẫn công khai: <code className="rounded bg-border px-1 py-0.5">/api/extension/download</code> trên domain BE
                (vd <code className="rounded bg-border px-1 py-0.5">https://&lt;domain-be&gt;/api/extension/download</code>).
              </span>
            </div>
          ) : (
            <p className="rounded-lg bg-background p-3 text-xs text-muted">Chưa có file nào được phát hành.</p>
          )}

          <form onSubmit={upload} className="space-y-2">
            <input ref={fileRef} type="file" accept=".zip" className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm" />
            {progress !== null && (
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-background">
                  <div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-1 text-xs text-muted">Đang tải lên… {progress}%</div>
              </div>
            )}
            {uploadError && <p className="text-xs text-danger">{uploadError}</p>}
            {msg && <p className="text-xs text-success">{msg}</p>}
            <Button disabled={progress !== null}>
              {progress !== null ? "Đang tải lên…" : data?.available ? "Tải phiên bản mới (thay bản cũ)" : "Tải file lên"}
            </Button>
            <p className="text-xs text-muted">Link tải cho khách luôn cố định, không đổi dù thay file bao nhiêu lần.</p>
          </form>
        </Card>
      )}
    </div>
  );
}
