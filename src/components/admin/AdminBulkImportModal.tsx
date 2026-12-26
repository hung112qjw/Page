import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { PostSection } from '../../types/database';
import {
  BULK_SAMPLE_JSON,
  BULK_SAMPLE_PIPE,
  parseBulkInput,
} from '../../utils/bulkImport';
import { CONTENT_SECTIONS, CONTENT_TYPE_LABELS, getSectionByKey } from '../../utils/constants';

interface AdminBulkImportModalProps {
  onClose: () => void;
  onImported: (count: number) => Promise<void>;
}

export function AdminBulkImportModal({ onClose, onImported }: AdminBulkImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [defaultSection, setDefaultSection] = useState<PostSection>('video_tu_hoc');
  const [defaultPublished, setDefaultPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(
    () => parseBulkInput(rawText, defaultSection, defaultPublished),
    [rawText, defaultSection, defaultPublished]
  );

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const content = await file.text();
      setRawText(content);
    } catch {
      setError('Không thể đọc file đã chọn.');
    } finally {
      event.target.value = '';
    }
  }

  async function handleImport() {
    if (summary.validPayloads.length === 0) {
      setError('Chưa có dòng dữ liệu hợp lệ nào để nhập.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const { error: dbError } = await supabase
        .from('posts')
        .insert(summary.validPayloads);

      if (dbError) {
        setError('Lưu hàng loạt thất bại. Vui lòng kiểm tra dữ liệu và quyền Admin.');
        return;
      }

      await onImported(summary.validPayloads.length);
      onClose();
    } catch {
      setError('Lỗi kết nối khi nhập dữ liệu hàng loạt.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-import-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="bulk-import-title" className="text-lg sm:text-xl font-bold text-slate-900">
              Thêm nhanh nội dung hàng loạt
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Dán danh sách phân cách bằng dấu <code className="font-mono bg-slate-100 px-1 rounded">|</code>, copy thẳng từ Excel/Google Sheets (Tab), hoặc dán mảng JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Format guide & actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-4">
              <label
                htmlFor="bulk-default-section"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Chuyên mục mặc định (nếu dòng để trống)
              </label>
              <select
                id="bulk-default-section"
                name="defaultSection"
                value={defaultSection}
                onChange={(e) => setDefaultSection(e.target.value as PostSection)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {CONTENT_SECTIONS.map((sec) => (
                  <option key={sec.key} value={sec.key}>
                    {sec.title} ({sec.key})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-8 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRawText(BULK_SAMPLE_PIPE)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Chèn mẫu Excel / dấu |
              </button>
              <button
                type="button"
                onClick={() => setRawText(BULK_SAMPLE_JSON)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                <FileJson className="w-4 h-4" />
                Chèn mẫu JSON
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">
                <Upload className="w-4 h-4" />
                Tải file .txt / .tsv / .json
                <input
                  type="file"
                  accept=".txt,.tsv,.csv,.json"
                  onChange={(e) => void handleFileUpload(e)}
                  className="hidden"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 ml-auto cursor-pointer">
                <input
                  type="checkbox"
                  checked={defaultPublished}
                  onChange={(e) => setDefaultPublished(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                Đăng công khai ngay
              </label>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900">Thứ tự cột nhanh: </span>
            <code className="font-mono text-blue-700">
              section | sub_category | title | source_url | description | content_type | author_name | thumbnail_url
            </code>
            <span className="block text-slate-500 mt-1">
              • Mã <code>section</code> hợp lệ: <code>video_cam_hung</code>, <code>san_pham</code>, <code>tuyen_sinh</code>, <code>video_tu_hoc</code>, <code>sach</code>, <code>hoat_dong</code> (có thể gõ tiếng Việt như <em>Video tự học</em>, <em>Sách</em>...). • Tự đoán <code>content_type</code> từ link YouTube/Drive/Canva.
            </span>
          </div>

          <textarea
            id="bulk-raw-input"
            name="bulkInput"
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Dán các dòng từ Excel/Google Sheets, danh sách phân cách bằng dấu |, hoặc mảng JSON [...] vào đây..."
            className="w-full px-3.5 py-3 rounded-xl border border-slate-200 font-mono text-xs sm:text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:outline-none leading-relaxed"
          />

          {/* Summary & Warnings */}
          {summary.rows.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  Định dạng: {summary.format === 'json' ? 'JSON' : 'Bảng / Dòng'}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {summary.validPayloads.length} dòng hợp lệ
                </span>
                {summary.invalidCount > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700">
                    <XCircle className="w-3.5 h-3.5" />
                    {summary.invalidCount} dòng lỗi (sẽ bỏ qua)
                  </span>
                ) : null}
              </div>

              {summary.driveWarningCount > 0 ? (
                <p className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  Phát hiện <strong>{summary.driveWarningCount}</strong> link Google Drive — hãy đảm bảo các file đã bật quyền <strong>"Bất kỳ ai có đường liên kết đều xem được"</strong>.
                </p>
              ) : null}

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
                    <tr>
                      <th className="px-3 py-2 w-12">Dòng</th>
                      <th className="px-3 py-2">Tiêu đề</th>
                      <th className="px-3 py-2 hidden sm:table-cell">Chuyên mục</th>
                      <th className="px-3 py-2 hidden md:table-cell">Loại</th>
                      <th className="px-3 py-2">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.rows.map((row) => (
                      <tr key={row.rowNumber} className={row.valid ? '' : 'bg-red-50/50'}>
                        <td className="px-3 py-2 text-slate-500">#{row.rowNumber}</td>
                        <td className="px-3 py-2 font-medium text-slate-900 max-w-xs truncate">
                          {row.rawTitle}
                        </td>
                        <td className="px-3 py-2 hidden sm:table-cell text-slate-600">
                          {row.payload ? getSectionByKey(row.payload.section).shortTitle : '—'}
                        </td>
                        <td className="px-3 py-2 hidden md:table-cell text-slate-600">
                          {row.payload ? CONTENT_TYPE_LABELS[row.payload.content_type] : '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.valid ? (
                            <span className="text-emerald-700 font-medium">Sẵn sàng</span>
                          ) : (
                            <span className="text-red-700">{row.errors.join(' ')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              {error}
            </p>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={submitting || summary.validPayloads.length === 0}
            onClick={() => void handleImport()}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {submitting
              ? 'Đang nhập...'
              : `Nhập ${summary.validPayloads.length} bài hợp lệ`}
          </button>
        </div>
      </div>
    </div>
  );
}
