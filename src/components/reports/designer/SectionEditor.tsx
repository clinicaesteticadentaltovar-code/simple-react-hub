import { useState } from "react";
import { GripVertical, ChevronDown, ChevronUp, Plus, Settings, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldEditor } from "./FieldEditor";
import { SectionConfig, ReportField, fontFamilies, fontSizes } from "@/types/reportDesigner";

interface SectionEditorProps {
  section: SectionConfig;
  onUpdate: (section: SectionConfig) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
  dragHandleProps?: any;
}

export function SectionEditor({
  section,
  onUpdate,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  dragHandleProps,
}: SectionEditorProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  const handleChange = (key: keyof SectionConfig, value: any) => {
    onUpdate({ ...section, [key]: value });
  };

  const handleFieldUpdate = (updatedField: ReportField) => {
    const updatedFields = section.fields.map((f) =>
      f.id === updatedField.id ? updatedField : f
    );
    handleChange('fields', updatedFields);
  };

  const handleFieldDelete = (fieldId: string) => {
    const updatedFields = section.fields.filter((f) => f.id !== fieldId);
    handleChange('fields', updatedFields);
  };

  const handleAddField = () => {
    const newField: ReportField = {
      id: `field_${Date.now()}`,
      label: 'Nuevo Campo',
      type: 'text',
      required: false,
      order: section.fields.length,
      labelWidth: 35,
      valueWidth: 65,
      fontSize: 11,
      fontFamily: 'Arial',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textColor: '#000000',
      bgColor: '#f9fafb',
    };
    handleChange('fields', [...section.fields, newField]);
  };

  const moveField = (index: number, direction: 'up' | 'down') => {
    const newFields = [...section.fields];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= newFields.length) return;
    
    [newFields[index], newFields[newIndex]] = [newFields[newIndex], newFields[index]];
    newFields.forEach((f, i) => (f.order = i));
    handleChange('fields', newFields);
  };

  return (
    <Card className={!section.visible ? 'opacity-60' : ''}>
      <CardHeader className="py-3">
        <div className="flex items-center gap-2">
          <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing">
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </div>
          
          <Collapsible open={isOpen} onOpenChange={setIsOpen} className="flex-1">
            <div className="flex items-center justify-between">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="p-0 h-auto hover:bg-transparent">
                  <CardTitle className="text-base flex items-center gap-2">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronUp className="h-4 w-4" />
                    )}
                    {section.name}
                  </CardTitle>
                </Button>
              </CollapsibleTrigger>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleChange('visible', !section.visible)}
                  title={section.visible ? 'Ocultar sección' : 'Mostrar sección'}
                >
                  {section.visible ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </Button>

                <Dialog open={showSettings} onOpenChange={setShowSettings}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Configurar Sección</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="space-y-2">
                        <Label>Nombre de la Sección</Label>
                        <Input
                          value={section.name}
                          onChange={(e) => handleChange('name', e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Fuente Título</Label>
                          <Select
                            value={section.titleFontFamily}
                            onValueChange={(value) => handleChange('titleFontFamily', value)}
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
                          <Label className="text-xs">Tamaño</Label>
                          <Select
                            value={String(section.titleFontSize)}
                            onValueChange={(value) => handleChange('titleFontSize', parseInt(value))}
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
                        <div className="space-y-2">
                          <Label className="text-xs">Peso</Label>
                          <Select
                            value={section.titleFontWeight}
                            onValueChange={(value: 'normal' | 'bold') => handleChange('titleFontWeight', value)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="normal">Normal</SelectItem>
                              <SelectItem value="bold">Negrita</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Color del Título</Label>
                        <div className="flex gap-2">
                          <Input
                            type="color"
                            value={section.titleColor}
                            onChange={(e) => handleChange('titleColor', e.target.value)}
                            className="w-12 h-10 p-1 cursor-pointer"
                          />
                          <Input
                            value={section.titleColor}
                            onChange={(e) => handleChange('titleColor', e.target.value)}
                            className="flex-1"
                          />
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onMoveUp}
                  disabled={isFirst}
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onMoveDown}
                  disabled={isLast}
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <CollapsibleContent>
              <CardContent className="pt-4 px-0">
                <div className="space-y-2">
                  {section.fields
                    .sort((a, b) => a.order - b.order)
                    .map((field, index) => (
                      <div key={field.id} className="flex items-center gap-1">
                        <div className="flex flex-col">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            onClick={() => moveField(index, 'up')}
                            disabled={index === 0}
                          >
                            <ChevronUp className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            onClick={() => moveField(index, 'down')}
                            disabled={index === section.fields.length - 1}
                          >
                            <ChevronDown className="h-3 w-3" />
                          </Button>
                        </div>
                        <div className="flex-1">
                          <FieldEditor
                            field={field}
                            onUpdate={handleFieldUpdate}
                            onDelete={handleFieldDelete}
                          />
                        </div>
                      </div>
                    ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddField}
                  className="mt-4 w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar Campo
                </Button>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </CardHeader>
    </Card>
  );
}
