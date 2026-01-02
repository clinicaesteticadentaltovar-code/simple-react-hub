import { useRef } from "react";
import { Upload, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SignatureConfig, fontFamilies, fontSizes } from "@/types/reportDesigner";

interface SignatureEditorProps {
  signature: SignatureConfig;
  onUpdate: (signature: SignatureConfig) => void;
}

export function SignatureEditor({ signature, onUpdate }: SignatureEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (key: keyof SignatureConfig, value: any) => {
    onUpdate({ ...signature, [key]: value });
  };

  const handleSignatureUpload = (file: File) => {
    const url = URL.createObjectURL(file);
    handleChange('signatureImage', url);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Configuración de Firma</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Imagen de Firma */}
        <div className="space-y-4">
          <Label className="text-sm font-medium">Imagen de Firma</Label>
          <div className="flex gap-4 items-center">
            <div
              className="w-48 h-24 border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer hover:border-primary transition-colors overflow-hidden"
              onClick={() => fileInputRef.current?.click()}
            >
              {signature.signatureImage ? (
                <img
                  src={signature.signatureImage}
                  alt="Firma"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <div className="text-center">
                  <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-1" />
                  <span className="text-xs text-muted-foreground">Subir firma</span>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleSignatureUpload(file);
              }}
            />
            {signature.signatureImage && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleChange('signatureImage', '')}
              >
                Eliminar
              </Button>
            )}
          </div>
        </div>

        {/* Información de Firma */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Nombre del Firmante</Label>
            <Input
              value={signature.signatureName}
              onChange={(e) => handleChange('signatureName', e.target.value)}
              placeholder="Ej: Ronald Meza Lazo"
            />
          </div>
          <div className="space-y-2">
            <Label>Cargo / Posición</Label>
            <Input
              value={signature.signaturePosition}
              onChange={(e) => handleChange('signaturePosition', e.target.value)}
              placeholder="Ej: Supervisor de TI"
            />
          </div>
        </div>

        {/* Tipografía */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Fuente</Label>
            <Select
              value={signature.fontFamily}
              onValueChange={(value) => handleChange('fontFamily', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {fontFamilies.map((font) => (
                  <SelectItem key={font} value={font} style={{ fontFamily: font }}>
                    {font}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Tamaño de Fuente</Label>
            <Select
              value={String(signature.fontSize)}
              onValueChange={(value) => handleChange('fontSize', parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {fontSizes.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}px
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
