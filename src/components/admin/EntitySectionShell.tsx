import { useState, type ReactNode } from "react";
import { Search, Inbox, Plus, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface EntitySectionShellProps<T extends { id: string }> {
  title: string;
  description: string;
  icon?: React.ElementType;
  items: T[] | null;
  searchValue: string;
  onSearch: (v: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  addLabel: string;
  onAdd: () => void;
  columns: { header: string; render: (item: T) => ReactNode; className?: string }[];
  renderActions: (item: T) => ReactNode;
  renderDetails?: (item: T) => ReactNode;
  deleteTarget: T | null;
  onDeleteConfirm: () => void;
  onDeleteDialogOpenChange: (open: boolean) => void;
  deleteLabel: (item: T) => string;
  widgets: ReactNode;
  formDialog: ReactNode;
  bottomPanels?: ReactNode;
}

export default function EntitySectionShell<T extends { id: string }>({
  title, description, icon: Icon, items, searchValue, onSearch, searchPlaceholder, filters,
  addLabel, onAdd, columns, renderActions, renderDetails,
  deleteTarget, onDeleteConfirm, onDeleteDialogOpenChange, deleteLabel,
  widgets, formDialog, bottomPanels,
}: EntitySectionShellProps<T>) {
  const [detailItem, setDetailItem] = useState<T | null>(null);

  const filtered = (items ?? []).filter((item) =>
    JSON.stringify(item).toLowerCase().includes(searchValue.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* ЗАГОЛОВОК */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          {Icon && (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500 dark:bg-orange-500/20 dark:text-orange-400 border border-orange-500/20 dark:border-orange-500/30">
              <Icon className="h-6 w-6" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
            <p className="text-sm text-muted-foreground dark:text-slate-400">{description}</p>
          </div>
        </div>
        {/* КНОПКА "ДОБАВИТЬ" ТЕПЕРЬ ПРОСТО ВЫЗЫВАЕТ onAdd */}
        <Button className="bg-orange-500 hover:bg-orange-600 text-white" onClick={onAdd}>
          <Plus className="h-4 w-4 mr-2" />
          {addLabel}
        </Button>
      </div>

      {widgets}
      {bottomPanels}

      {/* ТАБЛИЦА */}
      <Card className="dark:bg-slate-900/50 dark:border-slate-800">
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-3 pb-4">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground dark:text-slate-400" />
              <Input 
                value={searchValue} 
                onChange={(e) => onSearch(e.target.value)} 
                placeholder={searchPlaceholder ?? "Поиск..."} 
                className="pl-9 dark:bg-slate-800/50 dark:border-slate-700" 
              />
            </div>
            {filters}
          </div>

          {!items ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full dark:bg-slate-800" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground dark:text-slate-400">
              <Inbox className="h-8 w-8" />
              <p className="text-sm">Записи не найдены</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="dark:border-slate-800 hover:bg-transparent">
                    {columns.map((c) => (
                      <TableHead key={c.header} className={cn("whitespace-nowrap dark:text-slate-300", c.className)}>{c.header}</TableHead>
                    ))}
                    <TableHead className="text-right dark:text-slate-300">Действия</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((item) => (
                    <TableRow 
                      key={item.id} 
                      className="group dark:border-slate-800 dark:hover:bg-slate-800/50 cursor-pointer"
                      onClick={() => setDetailItem(item)}
                    >
                      {columns.map((c) => (
                        <TableCell key={c.header} className={cn("whitespace-nowrap dark:text-slate-200", c.className)}>{c.render(item)}</TableCell>
                      ))}
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          {renderDetails && (
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDetailItem(item)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          {renderActions(item)}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {formDialog}

      {/* ДИАЛОГ ПРОСМОТРА */}
      <Dialog open={!!detailItem} onOpenChange={(o) => !o && setDetailItem(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-slate-900 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-white">Детали записи</DialogTitle>
          </DialogHeader>
          {detailItem && renderDetails && renderDetails(detailItem)}
        </DialogContent>
      </Dialog>

      {/* УДАЛЕНИЕ */}
      <AlertDialog open={!!deleteTarget} onOpenChange={onDeleteDialogOpenChange}>
        <AlertDialogContent className="dark:bg-slate-900 dark:border-slate-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="dark:text-white">Удалить запись?</AlertDialogTitle>
            <AlertDialogDescription className="dark:text-slate-400">
              {deleteTarget ? deleteLabel(deleteTarget) : ""} Это действие нельзя отменить.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Отмена</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={onDeleteConfirm}>
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}