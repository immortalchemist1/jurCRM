import { useState, useRef, type DragEvent, type ChangeEvent } from "react";
import { uploadFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { Paperclip, Upload, X, Loader2, FileText, Image, File } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface PendingAttachment {
  fileName: string;
  fileUrl: string;
  localFile?: File;
}

interface Props {
  attachments: PendingAttachment[];
  onChange: (attachments: PendingAttachment[]) => void;
  disabled?: boolean;
}

function fileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (ext === "pdf") return <FileText className="h-4 w-4 text-red-500" />;
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext))
    return <Image className="h-4 w-4 text-blue-500" />;
  return <File className="h-4 w-4 text-muted-foreground" />;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AttachmentUploader({ attachments, onChange, disabled }: Props) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);
    const results: PendingAttachment[] = [];
    try {
      for (const file of Array.from(files)) {
        const res = await uploadFile(file);
        results.push({ fileName: res.fileName, fileUrl: res.fileUrl });
      }
      onChange([...attachments, ...results]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(e.type === "dragover");
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  const remove = (idx: number) =>
    onChange(attachments.filter((_, i) => i !== idx));

  return (
    <div className="space-y-2">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onClick={() => !disabled && inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors select-none",
          dragOver
            ? "border-primary bg-primary/5"
            : "border-border hover:border-muted-foreground/40 hover:bg-muted/20",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.docx,.doc,.xlsx"
          className="hidden"
          onChange={handleChange}
          disabled={disabled}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-xs">Загрузка...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
            <Upload className="h-6 w-6" />
            <span className="text-xs font-medium">
              Перетащите файлы или нажмите для выбора
            </span>
            <span className="text-xs text-muted-foreground/70">
              PDF, PNG, JPG, DOCX до 50 МБ
            </span>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <X className="h-3 w-3" /> {error}
        </p>
      )}

      {/* Uploaded list */}
      {attachments.length > 0 && (
        <div className="space-y-1">
          {attachments.map((att, i) => (
            <div
              key={i}
              className="flex items-center gap-2 bg-muted/40 rounded px-2.5 py-1.5 group text-sm"
            >
              {fileIcon(att.fileName)}
              {att.fileUrl ? (
                <a
                  href={att.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 truncate text-primary hover:underline"
                >
                  {att.fileName}
                </a>
              ) : (
                <span className="flex-1 truncate">{att.fileName}</span>
              )}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
