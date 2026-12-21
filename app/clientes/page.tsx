"use client"

import { useState, useEffect } from "react"
import { z } from "zod"
import { Eye, EyeOff, TrendingUp, Wallet } from "lucide-react"
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  SortingState,
  getSortedRowModel,
} from "@tanstack/react-table"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AppShell } from "@/components/app-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiClient } from "@/lib/api-client"

const clientFormSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  whatsapp: z.string().min(1, "El número de WhatsApp es requerido"),
  amount: z.number().positive("El monto debe ser un número positivo"),
  observations: z.string().optional().default(""),
  entryDate: z.string().min(1, "La fecha de entrada es requerida"),
  box: z.union([
    z.string().min(1, "El box es requerido"),
    z.array(z.string().min(1, "El box es requerido")).nonempty("El box es requerido"),
    z.number(),
    z.array(z.number()).nonempty("El box es requerido"),
  ]),
})

type ClientFormData = z.infer<typeof clientFormSchema>

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  onAddClient?: (client: Client) => void
}

function DataTable<TData, TValue>({
  columns,
  data,
  onAddClient,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([])
  
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  })

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [boxInput, setBoxInput] = useState('')
  const [boxValues, setBoxValues] = useState<string[]>([])

  const resetCreateClientForm = () => {
    setBoxInput('')
    setBoxValues([])
    setFieldErrors({})
    setError(null)
  }

  const parseBoxInput = (input: string) =>
    input
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)

  const prepareBoxPayload = (values: string[]) => {
    const boxes = values.map((value) => value.trim()).filter(Boolean)
    if (boxes.length === 0) {
      return ''
    }

    return boxes.join(', ')
  }

  const handleAddBox = () => {
    const values = parseBoxInput(boxInput)

    if (values.length === 0) {
      setFieldErrors((prev) => ({ ...prev, box: 'Agrega al menos un box válido.' }))
      return
    }

    setFieldErrors((prev) => ({ ...prev, box: '' }))
    setBoxValues((prev) => {
      const uniqueBoxes = [...prev]
      values.forEach((value) => {
        if (!uniqueBoxes.includes(value)) {
          uniqueBoxes.push(value)
        }
      })
      return uniqueBoxes
    })
    setBoxInput('')
  }

  const handleRemoveBox = (value: string) => {
    setBoxValues((prev) => prev.filter((box) => box !== value))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    const formData = new FormData(e.currentTarget)
    const additionalBoxes = parseBoxInput(boxInput)
    const allBoxes = [...new Set([...boxValues, ...additionalBoxes])]
    const boxPayload = prepareBoxPayload(allBoxes)
    const formDataObj = {
      name: formData.get('name') as string,
      whatsapp: formData.get('whatsapp') as string,
      amount: formData.get('amount') ? parseFloat(formData.get('amount') as string) : 0,
      entryDate: formData.get('entryDate') as string,
      observations: formData.get('observations') as string,
      box: boxPayload,
    }

    const result = clientFormSchema.safeParse(formDataObj)

    if (!result.success) {
      const errors: Record<string, string> = {}
      result.error.issues.forEach((err) => {
        const field = err.path[0]
        if (typeof field === 'string') {
          errors[field] = err.message
        }
      })
      setFieldErrors(errors)
      return
    }

    setLoading(true)

    const response = await apiClient.post('/api/clients', result.data) as { data: Client; error?: string }

    if (response.error) {
      setError(response.error)
      setLoading(false)
      return
    }

    if (onAddClient) {
      onAddClient(response.data)
    }
    resetCreateClientForm()
    setOpen(false)
    setLoading(false)
  }

  return (<>
    <div className="flex justify-between items-center mb-6">
      <div className="text-sm text-gray-500">
        {data.length} cliente{data.length !== 1 ? 's' : ''}
      </div>
      <button
        onClick={() => {
          resetCreateClientForm()
          setOpen(true)
        }}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 font-semibold shadow-md hover:shadow-lg flex items-center gap-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
        Agregar cliente
      </button>
    </div>

    {open && (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="bg-gray-900 rounded-xl shadow-2xl p-8 max-w-md w-full border border-gray-700 animate-in zoom-in-95 duration-200">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white mb-2">Agregar nuevo cliente</h2>
            <p className="text-sm text-gray-400">
              Completa el formulario para registrar un nuevo cliente.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Nombre completo
                </label>
                <Input id="name" name="name" placeholder="Ej: Juan Pérez" className="bg-gray-800 border-gray-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                {fieldErrors.name && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    {fieldErrors.name}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-300 mb-1.5">
                  WhatsApp
                </label>
                <Input id="whatsapp" name="whatsapp" placeholder="Ej: 54911..." className="bg-gray-800 border-gray-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                {fieldErrors.whatsapp && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    {fieldErrors.whatsapp}
                  </p>
                )}
              </div>
              <div className="col-span-2">
                <label htmlFor="boxInput" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Box
                </label>
                <div className="flex gap-2">
                  <Input
                    id="boxInput"
                    value={boxInput}
                    onChange={(e) => setBoxInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddBox()
                      }
                    }}
                    placeholder="Ej: 12 o 12, 13, 14"
                    className="bg-gray-800 border-gray-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={handleAddBox}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 font-medium"
                  >
                    Agregar
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-2">Puedes agregar uno o varios boxes; se guardará como valor único o como lista.</p>
                {boxValues.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {boxValues.map((boxValue) => (
                      <span key={boxValue} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-700 text-white text-xs">
                        {boxValue}
                        <button
                          type="button"
                          onClick={() => handleRemoveBox(boxValue)}
                          className="text-white/70 hover:text-white"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {fieldErrors.box && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    {fieldErrors.box}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Monto mensual
                </label>
                <Input id="amount" name="amount" type="number" placeholder="Ej: 5000" className="bg-gray-800 border-gray-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                {fieldErrors.amount && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    {fieldErrors.amount}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="entryDate" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Fecha de entrada
                </label>
                <Input id="entryDate" name="entryDate" type="date" className="bg-gray-800 border-gray-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                {fieldErrors.entryDate && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    {fieldErrors.entryDate}
                  </p>
                )}
              </div>
              <div className="col-span-2">
                <label htmlFor="observations" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Observaciones
                </label>
                <Input id="observations" name="observations" placeholder="Notas adicionales (opcional)" className="bg-gray-800 border-gray-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
            </div>
            {error && (
              <div className="text-sm text-red-400 bg-red-950/30 p-4 rounded-lg border border-red-800 flex items-start gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 flex-shrink-0">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                {error}
              </div>
            )}
            <div className="flex gap-3 justify-end pt-4 border-t border-gray-700">
              <button
                type="button"
                onClick={() => {
                  resetCreateClientForm()
                  setOpen(false)
                }}
                disabled={loading}
                className="px-4 py-2.5 text-gray-300 bg-gray-800 rounded-lg hover:bg-gray-700 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
                    </svg>
                    Guardando...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                      <polyline points="17 21 17 13 7 13 7 21"></polyline>
                      <polyline points="7 3 7 8 15 8"></polyline>
                    </svg>
                    Guardar cliente
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    <div className="rounded-xl border border-gray-700 overflow-hidden shadow-sm">
      <Table>
        <TableHeader className="bg-gray-800/50">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                return (
                  <TableHead 
                    key={header.id}
                    className={header.column.getCanSort() ? "cursor-pointer hover:bg-gray-800 transition-colors" : ""}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                      {header.column.getCanSort() && (
                        <span className="text-gray-400">
                          {header.column.getIsSorted() === 'asc' && (
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="12" y1="5" x2="12" y2="19"></line>
                              <polyline points="19 12 12 5 5 12"></polyline>
                            </svg>
                          )}
                          {header.column.getIsSorted() === 'desc' && (
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="12" y1="5" x2="12" y2="19"></line>
                              <polyline points="5 12 12 19 19 12"></polyline>
                            </svg>
                          )}
                          {header.column.getCanSort() && !header.column.getIsSorted() && (
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-30">
                              <line x1="12" y1="5" x2="12" y2="19"></line>
                              <polyline points="19 12 12 5 5 12"></polyline>
                            </svg>
                          )}
                        </span>
                      )}
                    </div>
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody className="divide-y divide-gray-700">
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() && "selected"}
                className="hover:bg-gray-800/50 transition-colors"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-32 text-center text-gray-400">
                <div className="flex flex-col items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-50">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                  <p className="text-sm font-medium">No hay clientes registrados</p>
                  <p className="text-xs opacity-70">Comienza agregando uno nuevo</p>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  </>)
}



interface Client {
  _id: string
  name: string
  whatsapp: string
  entryDate: string
  amount: number
  observations: string
  createdAt: string
  updatedAt: string
  __v: number
  estado?: string
  daysRemaining?: number
  nextDueDate?: string
  monthsOwed?: number
  box?: string | string[]
}

const getNextMonthlyDueDate = (date: string) => {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number)
  if (!year || !month || !day) return null

  const today = new Date()
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const dueMonth = new Date(year, month - 1, 1)
  let dueDate = new Date(year, month - 1, Math.min(day, new Date(year, month, 0).getDate()))

  while (dueDate < todayDate) {
    dueMonth.setMonth(dueMonth.getMonth() + 1)
    const lastDayOfMonth = new Date(dueMonth.getFullYear(), dueMonth.getMonth() + 1, 0).getDate()
    dueDate = new Date(dueMonth.getFullYear(), dueMonth.getMonth(), Math.min(day, lastDayOfMonth))
  }

  return dueDate
}

const createColumns = (
  onDelete: (id: string) => void
): ColumnDef<Client>[] => [
  {
    accessorKey: "box",
    header: "Box",
    cell: ({ row }) => {
      const boxValue = row.getValue("box") as unknown
      const boxes = (Array.isArray(boxValue) ? boxValue : [boxValue ?? ""])
        .flatMap((value) => String(value).split(","))
        .map((value) => value.trim())
        .filter(Boolean)

      if (boxes.length === 0) return <span className="text-gray-500">-</span>

      return (
        <div className="flex flex-wrap gap-1.5">
          {boxes.map((box, index) => (
            <span
              key={`${box}-${index}`}
              className="inline-flex items-center rounded-full border border-blue-400/30 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-200"
            >
              {box}
            </span>
          ))}
        </div>
      )
    },
  },
  {
    accessorKey: "name",
    header: "Nombre",
  },
  {
    accessorKey: "whatsapp",
    header: "Whatsapp",
    cell: ({ row }) => {
      const whatsapp = row.getValue("whatsapp") as string
      const message = "Hola, te recordamos el pago correspondiente a este mes. ¡Gracias!"
      const whatsappUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`
      
      return (
        <div className="flex items-center justify-between gap-2">
          <span className="text-gray-100">{whatsapp}</span>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-all duration-200 shadow-sm hover:shadow-md whitespace-nowrap"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l -.362-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Recordar
          </a>
        </div>
      )
    },
  },
  {
    accessorKey: "amount",
    header: "Monto",
    cell: ({ row }) => {
      const amount = row.getValue("amount") as number
      return `$${amount.toLocaleString()}`
    },
  },
  {
    accessorKey: "entryDate",
    header: "Fecha de Entrada",
    cell: ({ row }) => {
      const date = new Date(row.getValue("entryDate") as string)
      return date.toLocaleDateString()
    },
  },
  {
    accessorKey: "daysRemaining",
    header: "Días Restantes",
    cell: ({ row }) => {
      const days = row.getValue("daysRemaining") as number
      if (days === undefined) return <span className="text-gray-500">-</span>

      if (days <= 0) {
        return (
          <span className="inline-flex items-center rounded-full border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300">
            {days < 0 ? `Vencido hace ${Math.abs(days)} días` : "Vencido"}
          </span>
        )
      }

      return (
        <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
          {days} {days === 1 ? "día" : "días"}
        </span>
      )
    },
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      const daysA = rowA.getValue("daysRemaining") as number
      const daysB = rowB.getValue("daysRemaining") as number
      if (daysA === undefined) return 1
      if (daysB === undefined) return -1
      return daysA - daysB
    },
  },
  {
    accessorKey: "nextDueDate",
    header: "Próximo Vencimiento",
    cell: ({ row }) => {
      const date = row.getValue("nextDueDate") as string
      if (!date) return '-'
      const nextMonthlyDueDate = getNextMonthlyDueDate(date)
      if (!nextMonthlyDueDate) return new Date(date).toLocaleDateString()

      const today = new Date()
      const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      const daysUntilDue = Math.round((nextMonthlyDueDate.getTime() - todayDate.getTime()) / 86400000)
      const hasDebt = (row.original.monthsOwed ?? 0) > 0
      const timeUntilDue = daysUntilDue === 0
        ? hasDebt ? "Se suma otro mes adeudado hoy" : "Vence hoy"
        : hasDebt
          ? `Se suma otro mes adeudado en ${daysUntilDue} ${daysUntilDue === 1 ? "día" : "días"}`
          : `Faltan ${daysUntilDue} ${daysUntilDue === 1 ? "día" : "días"}`

      return (
        <div className="space-y-1">
          <div>{nextMonthlyDueDate.toLocaleDateString()}</div>
          <p className={`text-xs ${hasDebt ? "text-red-300" : "text-gray-400"}`}>
            {timeUntilDue}
          </p>
        </div>
      )
    },
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      const dateA = rowA.getValue("nextDueDate") as string
      const dateB = rowB.getValue("nextDueDate") as string
      if (!dateA) return 1
      if (!dateB) return -1
      return new Date(dateA).getTime() - new Date(dateB).getTime()
    },
  },
  {
    accessorKey: "monthsOwed",
    header: "Meses Deudores",
    cell: ({ row }) => {
      const months = row.getValue("monthsOwed") as number
      return months !== undefined ? months : '-'
    },
  },

  {
    accessorKey: "actions",
    header: "Acciones",
    cell: ({ row }) => (
      <div className="flex gap-2">
        <a
          href={`/clientes/${row.original._id}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
          Ver más
        </a>
        <button
          onClick={() => onDelete(row.original._id)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          Eliminar
        </button>
      </div>
    ),
  },
]

export default function CustomerPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null)
  const [deletingClient, setDeletingClient] = useState(false)
  const [deleteClientError, setDeleteClientError] = useState<string | null>(null)
  const [totalDebt, setTotalDebt] = useState<number | null>(null)
  const [debtError, setDebtError] = useState(false)
  const [showMonthlyIncome, setShowMonthlyIncome] = useState(false)
  const [showPendingDebt, setShowPendingDebt] = useState(false)

 

  useEffect(() => {
    const fetchClients = async () => {
      try {
        setLoading(true)
        const response = await apiClient.get('/api/clients/getAllInfo')
        console.log('Response from API:', response)

        if (response.error) {
          const hasEmptyClientsMessage = typeof response.error === 'string' && response.error.toLowerCase().includes('no hay clientes')
          const isEmptyClients = response.status === 404 && hasEmptyClientsMessage

          if (response.status === 404 && !response.data) {
            // Backend may return 404 with no JSON body or generic error text when there are no clients.
            setClients([])
            setError(null)
          } else if (isEmptyClients) {
            setClients([])
            setError(null)
          } else {
            setError(response.error)
          }
        } else {
          const clientsData = Array.isArray(response.data?.clients) ? response.data.clients : (Array.isArray(response.data) ? response.data : [])
          console.log('Processed clients data:', clientsData)
          setClients(clientsData)
        }
      } catch (err) {
        setError('Error al cargar los clientes')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchClients()
  }, [])

  useEffect(() => {
    let active = true

    const fetchTotalDebt = async () => {
      setTotalDebt(null)
      setDebtError(false)

      const responses = await Promise.all(
        clients.map((client) =>
          apiClient.get<{ account: { totalDebt: number } }>(`/api/payments/getPaymentInfo/${client._id}`)
        )
      )

      if (!active) return

      if (responses.some((response) => response.error || typeof response.data?.account?.totalDebt !== "number" || !Number.isFinite(response.data.account.totalDebt))) {
        setDebtError(true)
        return
      }

      setTotalDebt(responses.reduce((sum, response) => sum + response.data!.account.totalDebt, 0))
    }

    if (!loading && !error) fetchTotalDebt()

    return () => { active = false }
  }, [clients, loading, error])

  if (loading) {
    return (
      <AppShell title="Clientes">
        <div className="flex flex-col justify-center items-center h-64 gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-gray-400 text-sm">Cargando clientes...</p>
        </div>
      </AppShell>
    )
  }

  if (error) {
    return (
      <AppShell title="Clientes">
        <div className="bg-red-950/30 border border-red-800 rounded-lg p-4 flex items-start gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-400 flex-shrink-0 mt-0.5">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div>
            <p className="text-red-400 font-medium">Error</p>
            <p className="text-red-400 text-sm mt-1">{error}</p>
          </div>
        </div>
      </AppShell>
    )
  }

  const handleDeleteClient = (id: string) => {
    const client = clients.find((item) => item._id === id)
    if (!client) return
    setDeleteClientError(null)
    setClientToDelete(client)
  }

  const confirmDeleteClient = async () => {
    if (!clientToDelete) return
    setDeletingClient(true)
    setDeleteClientError(null)

    const response = await apiClient.delete(`/api/clients/${clientToDelete._id}`)
    setDeletingClient(false)

    if (response.error) {
      setDeleteClientError(response.error)
      return
    }

    setClients((prevClients) => prevClients.filter((client) => client._id !== clientToDelete._id))
    setClientToDelete(null)
  }

  const columns = createColumns(handleDeleteClient)

  const totalAmount = Array.isArray(clients) ? clients.reduce((sum, client) => sum + client.amount, 0) : 0

  return (
    <AppShell title="Clientes">
      <DataTable
        columns={columns}
        data={clients}
        onAddClient={(newClient) => setClients([...clients, newClient])}
      />
      <Dialog
        open={Boolean(clientToDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingClient) {
            setClientToDelete(null)
            setDeleteClientError(null)
          }
        }}
      >
        <DialogContent className="border-gray-700 bg-gray-900">
          <DialogHeader>
            <DialogTitle className="text-white">Eliminar cliente</DialogTitle>
            <DialogDescription className="text-gray-400">
              ¿Confirmas que deseas eliminar a {clientToDelete?.name}? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          {deleteClientError && <p role="alert" className="text-sm text-red-400">{deleteClientError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={deletingClient} onClick={() => setClientToDelete(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" disabled={deletingClient} onClick={confirmDeleteClient}>
              {deletingClient ? "Eliminando..." : "Eliminar cliente"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <section className="mt-8 grid gap-4 lg:grid-cols-2" aria-label="Resumen financiero">
        <div className="rounded-xl border border-blue-500/20 bg-gradient-to-br from-blue-950/60 via-gray-900 to-gray-900 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                <TrendingUp className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium text-gray-400">Ingresos mensuales totales</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
                  {showMonthlyIncome ? `$${totalAmount.toLocaleString("es-AR")}` : "••••••"}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowMonthlyIncome((visible) => !visible)}
              aria-label={showMonthlyIncome ? "Ocultar ingresos mensuales" : "Mostrar ingresos mensuales"}
              aria-pressed={showMonthlyIncome}
              title={showMonthlyIncome ? "Ocultar importe" : "Mostrar importe"}
              className="text-gray-400 hover:text-white"
            >
              {showMonthlyIncome ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-gradient-to-br from-amber-950/40 via-gray-900 to-gray-900 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium text-gray-400">Total pendiente de cobro</p>
                {debtError ? (
                  <p role="alert" className="mt-2 text-sm text-red-400">No se pudo calcular el total pendiente. Intenta recargar la página.</p>
                ) : totalDebt === null ? (
                  <p className="mt-2 text-sm text-gray-500">Calculando deuda...</p>
                ) : (
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
                    {showPendingDebt ? `$${totalDebt.toLocaleString("es-AR")}` : "••••••"}
                  </p>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowPendingDebt((visible) => !visible)}
              aria-label={showPendingDebt ? "Ocultar total pendiente" : "Mostrar total pendiente"}
              aria-pressed={showPendingDebt}
              title={showPendingDebt ? "Ocultar importe" : "Mostrar importe"}
              className="text-gray-400 hover:text-white"
            >
              {showPendingDebt ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </section>
    </AppShell>
  )
}
