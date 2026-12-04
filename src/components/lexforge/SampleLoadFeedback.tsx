import { useLexForge } from "@/lib/lexforge/store";

export function SampleLoadFeedback() {
  const { sampleFeedback, storageError } = useLexForge();
  return (
    <>
      {sampleFeedback ? (
        <p role={sampleFeedback.status === "error" ? "alert" : "status"} className={`mb-4 text-sm ${sampleFeedback.status === "error" ? "text-destructive" : "text-primary"}`}>
          {sampleFeedback.message}
        </p>
      ) : null}
      {storageError ? <p role="alert" className="mb-4 text-sm text-destructive">{storageError}</p> : null}
    </>
  );
}