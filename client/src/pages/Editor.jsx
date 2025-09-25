import React, { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import * as api from '../api/index.js'
import { addrFromRC, colIndexToName, rcFromAddr, recomputeAll } from '../utils/formula.js'
import { toCSV, download } from '../utils/export.js'
import {
  Box,
  Button,
  TextField,
  Card,
  Snackbar,
  Alert,
  IconButton,
  Tooltip,
  CircularProgress,
} from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline'
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline'
import FileDownloadIcon from '@mui/icons-material/FileDownload'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'

export default function Editor() {
  const { id } = useParams()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showToast, setShowToast] = useState(false)
  const [activeAddr, setActiveAddr] = useState('')
  const [editingAddr, setEditingAddr] = useState('')
  const [name, setName] = useState('')
  const [rows, setRows] = useState(0)
  const [cols, setCols] = useState(0)
  const [cells, setCells] = useState({})

  useEffect(() => {
    let mounted = true
    const loadTable = async () => {
      setLoading(true)
      try {
        const response = await api.getTable(id)
        if (!mounted) return
        const { table } = response
        setName(table.name)
        setRows(table.rows)
        setCols(table.cols)
        setCells(table.cells || {})
      } catch (err) {
        if (mounted) setError(err.message)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    loadTable()
    return () => { mounted = false }
  }, [id])

  const { values, errors } = useMemo(() => recomputeAll(cells), [cells])
  const setCellInput = (addr, input) => setCells(prev => ({ ...prev, [addr]: { input } }))
  const addRow = () => setRows(prev => prev + 1)
  const addCol = () => setCols(prev => prev + 1)

  const deleteRowAt = (rowIndex) => {
    if (rowIndex < 0 || rowIndex >= rows) return
    const updatedCells = {}
    Object.entries(cells).forEach(([addr, data]) => {
      const rc = rcFromAddr(addr)
      if (!rc) return
      if (rc.row < rowIndex) updatedCells[addr] = data
      else if (rc.row > rowIndex) updatedCells[addrFromRC(rc.row - 1, rc.col)] = data
    })
    setCells(updatedCells)
    setRows(prev => Math.max(0, prev - 1))
  }

  const deleteColAt = (colIndex) => {
    if (colIndex < 0 || colIndex >= cols) return
    const updatedCells = {}
    Object.entries(cells).forEach(([addr, data]) => {
      const rc = rcFromAddr(addr)
      if (!rc) return
      if (rc.col < colIndex) updatedCells[addr] = data
      else if (rc.col > colIndex) updatedCells[addrFromRC(rc.row, rc.col - 1)] = data
    })
    setCells(updatedCells)
    setCols(prev => Math.max(0, prev - 1))
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      await api.updateTable(id, { name, rows, cols, cells })
      setShowToast(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleExportCSV = () => {
    const csv = toCSV({ rows, cols, getValue: (addr) => values[addr] ?? '' })
    download(`${name || 'table'}.csv`, csv, 'text/csv;charset=utf-8')
  }

  const handleExportJSON = () => {
    const payload = { name, rows, cols, cells, values }
    download(`${name || 'table'}.json`, JSON.stringify(payload, null, 2), 'application/json')
  }

  if (loading) return (
    <Box className="h-screen flex items-center justify-center bg-gray-100">
      <CircularProgress color="primary" />
    </Box>
  )

  return (
    <Box className="h-screen flex flex-col p-4 bg-gray-50 font-sans mt-20" style={{ marginTop: '20px' }}>
      {/* Toolbar */}
      <Card className="flex flex-col md:flex-row justify-between items-center p-3 mb-3 shadow-md rounded-xl bg-white border border-gray-200 " >
        <Box className="flex-1 flex flex-wrap items-center gap-4 mb-2 md:mb-0" style={{ marginTop: '20px' , gap: '20px' }}>
          <TextField
            size="small"
            label="Table Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-w-[200px]"
            variant="outlined"
          />
          {activeAddr && (
            <Box className="flex items-center gap-2 text-gray-700">
              <span>{activeAddr}</span>: {cells[activeAddr]?.input || ''}
            </Box>
          )}
        </Box>

        <Box className="flex flex-wrap gap-2 items-center">
          <Tooltip title="Add Row">
            <IconButton color="primary" onClick={addRow}><AddCircleOutlineIcon /></IconButton>
          </Tooltip>
          <Tooltip title="Add Column">
            <IconButton color="primary" onClick={addCol}><AddCircleOutlineIcon /></IconButton>
          </Tooltip>
          <Button
            startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving}
            variant="contained"
            color="primary"
            className="!rounded-lg"
          >
            {saving ? 'Saving...' : 'Save'}
          </Button>
          <Tooltip title="Export CSV">
            <IconButton color="info" onClick={handleExportCSV}><FileDownloadIcon /></IconButton>
          </Tooltip>
          <Tooltip title="Export JSON">
            <IconButton color="info" onClick={handleExportJSON}><FileDownloadIcon /></IconButton>
          </Tooltip>
        </Box>
      </Card>

      {error && <Alert severity="error" className="mb-4 rounded-lg">{error}</Alert>}

      {/* Scrollable Spreadsheet */}
      <Box
  className="flex-1 overflow-auto border rounded-xl shadow-inner bg-white"
  sx={{
    scrollbarWidth: 'none', // Firefox
    '&::-webkit-scrollbar': { display: 'none' }, // Chrome, Safari, Edge
  }}
>
  <table className="w-max border-collapse table-fixed">
    <thead className="sticky top-0 bg-gray-100 z-20">
      <tr>
        <th className="w-12 p-2 border-r border-b border-gray-300 sticky left-0 z-30"></th>
        {Array.from({ length: cols }).map((_, c) => (
          <th key={c} className="min-w-[120px] p-2 border-r border-b border-gray-300 text-sm font-semibold text-gray-700">
            <Box className="flex items-center justify-between">
              <span>{colIndexToName(c)}</span>
              <Tooltip title="Delete Column">
                <IconButton size="small" onClick={() => deleteColAt(c)} color="error" className="!p-1 !hover:bg-gray-200">
                  <RemoveCircleOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r}>
          <th className="w-12 p-2 border-r border-b border-gray-300 sticky left-0 z-10 text-sm font-semibold text-gray-700">
            <Box className="flex items-center justify-between">
              <span>{r + 1}</span>
              <Tooltip title="Delete Row">
                <IconButton size="small" onClick={() => deleteRowAt(r)} color="error" className="!p-1 !hover:bg-gray-200">
                  <RemoveCircleOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </th>
          {Array.from({ length: cols }).map((_, c) => {
            const addr = addrFromRC(r, c)
            const raw = cells[addr]?.input || ''
            const value = values[addr] ?? ''
            const isError = errors.includes(addr)
            const isFocused = activeAddr === addr
            return (
              <td key={addr} className={`relative border border-gray-200 p-0.5 ${isFocused ? 'border-2 border-blue-500' : ''} ${isError ? 'bg-red-50' : ''}`}>
                <input
                  value={editingAddr === addr ? raw : value}
                  onFocus={() => {
                    setActiveAddr(addr)
                    setEditingAddr(addr)
                  }}
                  onBlur={() => setEditingAddr('')}
                  onChange={(e) => setCellInput(addr, e.target.value)}
                  className="w-full h-8 px-2 text-sm border-none outline-none bg-transparent rounded-sm"
                />
                {isError && (
                  <Tooltip title="Formula Error" placement="top">
                    <WarningAmberIcon fontSize="small" color="error" className="absolute top-0 right-0 m-0.5" />
                  </Tooltip>
                )}
              </td>
            )
          })}
        </tr>
      ))}
    </tbody>
  </table>
</Box>

      <Snackbar
        open={showToast}
        autoHideDuration={2000}
        onClose={() => setShowToast(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={() => setShowToast(false)} severity="success" variant="filled" className="rounded-lg">
          Saved successfully
        </Alert>
      </Snackbar>
    </Box>
  )
}
