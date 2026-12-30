import { useId, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

interface FileUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string, isUpload: boolean) => void;
  accept?: string;
  placeholder?: string;
  courseId?: string;
  lessonId?: string;
}

export function FileUploadField({
  label,
  value,
  onChange,
  accept = ".pdf",
  placeholder = "https://example.com/file.pdf",
  courseId,
  lessonId,
}: FileUploadFieldProps) {
  const [uploadMethod, setUploadMethod] = useState<"upload" | "url">("upload");
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const { toast } = useToast();
  const fieldId = useId();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Enforce PDF only
    const ext = file.name.split(".").pop()?.toLowerCase();
    const isPdf = file.type === "application/pdf" || ext === "pdf";
    if (!isPdf) {
      toast({
        title: "Invalid file type",
        description: "Only PDF files are allowed.",
        variant: "destructive",
      });
      event.currentTarget.value = "";
      return;
    }

    try {
      setUploading(true);
      setFileName(file.name);

      // Generate unique file path
      const fileExt = "pdf";
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = courseId && lessonId 
        ? `${courseId}/${lessonId}/${fileName}`
        : `uploads/${fileName}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from("lesson-files")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;

      // Store the storage path; viewer will resolve to signed/public URL
      onChange(data.path, true);

      toast({
        title: "File uploaded successfully",
        description: `${file.name} has been uploaded`,
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload file",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleUrlChange = (url: string) => {
    onChange(url, false);
  };

  const clearFile = () => {
    onChange("", false);
    setFileName("");
  };

  const storedName = fileName || (value && !/^https?:/i.test(value) ? value.split("/").pop() : "");

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={fieldId}>{label}</Label>
        <Tabs value={uploadMethod} onValueChange={(method) => setUploadMethod(method as "upload" | "url")}>
          <TabsList variant="segment" className="h-8 p-0.5">
            <TabsTrigger value="upload" className="h-7 px-2.5 text-xs">Upload</TabsTrigger>
            <TabsTrigger value="url" className="h-7 px-2.5 text-xs">Link</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {uploadMethod === "upload" ? (
        value && !uploading ? (
          <p className="flex items-center gap-2.5 rounded-lg border bg-card px-3 py-1.5 text-sm">
            <FileText className="h-4 w-4 shrink-0 text-eucalyptus" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-medium text-forest">{storedName || value}</span>
            <Button type="button" variant="ghost" size="sm" onClick={clearFile}>Remove</Button>
          </p>
        ) : (
          <Input id={fieldId} type="file" accept={accept} onChange={handleFileUpload} disabled={uploading} />
        )
      ) : (
        <Input id={fieldId} type="url" value={value} onChange={(event) => handleUrlChange(event.target.value)} placeholder={placeholder} />
      )}
      {uploading && <p className="text-meta" role="status">Uploading {fileName}...</p>}
    </div>
  );
}
