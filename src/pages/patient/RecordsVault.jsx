import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Eye, Trash2, Upload } from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import { toMillis } from "../../context/NotificationContext";
import AppHeader from "../../components/AppHeader";

// Record doc shape (seed): { patientId, fileName, fileType, sizeBytes,
// dataUrl, uploadedAt }. Files are stored as base64 data URLs directly on
// the document (no Firebase Storage — see firestore.rules). Firestore
// documents cap at 1 MB, so uploads are limited to ~700 KB.
const MAX_BYTES = 700 * 1024;

export default function RecordsVault() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);

  async function load() {
    const snap = await getDocs(
      query(collection(db, "records"), where("patientId", "==", user.uid))
    );
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => toMillis(b.uploadedAt) - toMillis(a.uploadedAt));
    setRecords(list);
    setLoading(false);
  }

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast.error(
        "That file is too large to store in the vault (limit ~700 KB)."
      );
      e.target.value = "";
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await addDoc(collection(db, "records"), {
          patientId: user.uid,
          fileName: file.name,
          fileType: file.type,
          sizeBytes: file.size,
          dataUrl: reader.result,
          uploadedAt: serverTimestamp(),
        });
        toast.success("Record uploaded");
        load();
      } catch {
        toast.error("Could not upload the record.");
      } finally {
        setUploading(false);
        e.target.value = "";
      }
    };
    reader.onerror = () => {
      toast.error("Could not read that file.");
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }

  async function handleDelete(record) {
    await deleteDoc(doc(db, "records", record.id));
    toast.success("Record deleted");
    load();
  }

  function isImage(record) {
    return (record.fileType || "").startsWith("image/");
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          Records Vault
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Your health records in one place. Doctors you have booked with can
          view them; nobody else can.
        </p>

        <label className="mt-6 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-line bg-white px-4 py-6 text-sm font-medium text-pine hover:border-pine">
          <Upload className="h-4 w-4" />
          {uploading ? "Uploading…" : "Upload a record (PDF or image, up to ~700 KB)"}
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={handleFile}
            disabled={uploading}
            className="hidden"
          />
        </label>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : records.length === 0 ? (
          <p className="mt-8 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
            No records yet. Upload your first one above.
          </p>
        ) : (
          <div className="mt-6 space-y-2">
            {records.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-white px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{r.fileName}</p>
                  <p className="text-xs text-ink/60">
                    {r.fileType} ·{" "}
                    {typeof r.sizeBytes === "number"
                      ? `${Math.round(r.sizeBytes / 1024)} KB`
                      : ""}
                    {" · "}
                    {new Date(toMillis(r.uploadedAt)).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  {isImage(r) && (
                    <button
                      type="button"
                      onClick={() => setPreview(r)}
                      className="flex items-center gap-1 rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  )}
                  <a
                    href={r.dataUrl}
                    download={r.fileName}
                    className="flex items-center gap-1 rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDelete(r)}
                    className="grid h-8 w-8 place-items-center rounded-md border border-line text-ink/60 hover:border-coral hover:text-coral"
                    aria-label={`Delete ${r.fileName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {preview && (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4"
            onClick={() => setPreview(null)}
          >
            <div className="max-h-[90vh] max-w-3xl overflow-auto rounded-md bg-white p-4">
              <p className="mb-3 text-sm font-medium text-ink">
                {preview.fileName}
              </p>
              <img
                src={preview.dataUrl}
                alt={preview.fileName}
                className="max-w-full"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
