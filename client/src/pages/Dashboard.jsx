import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as api from '../api/index.js'; // Assuming the API functions remain the same
// --- MUI Imports ---
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Paper,
  Grid,
  Skeleton,
  Dialog,
  DialogActions,
  DialogTitle,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
 
export default function Dashboard() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('Untitled');
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [tableToDelete, setTableToDelete] = useState(null);
 
  const navigate = useNavigate();
 
  const loadTables = async () => {
    setLoading(true);
    try {
      const response = await api.getTables();
      setTables(response.tables || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load tables.');
    } finally {
      setLoading(false);
    }
  };
 
  useEffect(() => {
    loadTables();
  }, []);
 
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    try {
      // Small optimization: prevent button click until API call is done
      const response = await api.createTable({ name, rows: 0, cols: 0, cells: {} });
      navigate(`/tables/${response.table.id}`);
    } catch (err) {
      setError(err.message || 'Failed to create table.');
    }
  };
 
  const handleDeleteConfirm = (id) => {
    setTableToDelete(id);
    setOpenDialog(true);
  };
 
  const handleDelete = async () => {
    setOpenDialog(false);
    if (!tableToDelete) return;
 
    try {
      await api.deleteTable(tableToDelete);
      await loadTables(); // Reload tables after successful deletion
      setTableToDelete(null);
    } catch (err) {
      setError(err.message || 'Failed to delete table.');
      setTableToDelete(null);
    }
  };
 
  const SkeletonLoader = () => (
<Box sx={{ mt: 3 }}>
      {Array.from({ length: 4 }).map((_, i) => (
<Paper key={i} elevation={1} sx={{ p: 2, mb: 2 }}>
<Grid container alignItems="center" spacing={2}>
<Grid item xs={8}>
<Skeleton variant="text" sx={{ fontSize: '1.25rem' }} width="60%" />
<Skeleton variant="text" sx={{ fontSize: '0.875rem' }} width="40%" />
</Grid>
<Grid item xs={4} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
<Skeleton variant="rectangular" width={70} height={36} />
<Skeleton variant="rectangular" width={70} height={36} />
</Grid>
</Grid>
</Paper>
      ))}
</Box>
  );
 
  return (
<Container maxWidth="lg" sx={{ py: 4 }}>
<Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 700, mb: 4 }}>
        Your Tables
</Typography>
 
      {/* Create Table Form */}
<Box component="form" onSubmit={handleCreate} sx={{ mb: 4 }}>
<Grid container spacing={2} alignItems="center">
<Grid item xs={12} md={9}>
<TextField
              fullWidth
              label="Enter a new table name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              variant="outlined"
            />
</Grid>
<Grid item xs={12} md={3}>
<Button
              fullWidth
              type="submit"
              variant="contained"
              color="primary"
              size="large"
              disabled={loading || !name.trim()}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : null}
>
              Create New Table
</Button>
</Grid>
</Grid>
</Box>
 
      {error && (
<Alert severity="error" sx={{ mb: 4 }}>
<Typography component="p" variant="body1" sx={{ fontWeight: 'bold' }}>
            An error occurred:
</Typography>
<Typography variant="body2">{error}</Typography>
</Alert>
      )}
 
      {/* Tables List */}
      {loading ? (
<SkeletonLoader />
      ) : (
<List sx={{ width: '100%' }}>
          {tables.length === 0 ? (
<Box sx={{ textAlign: 'center', py: 8 }}>
<Typography variant="h6" color="textSecondary">
                No tables yet. Create your first one to get started.
</Typography>
</Box>
          ) : (
            tables.map((table) => (
<Paper
                key={table.id}
                elevation={2}
                sx={{ mb: 2, transition: '0.3s', '&:hover': { elevation: 4 } }}
>
<ListItem
                  alignItems="flex-start"
                  secondaryAction={
<Box sx={{ display: 'flex', gap: 1 }}>
<Button
                        component={Link}
                        to={`/tables/${table.id}`}
                        variant="outlined"
                        startIcon={<OpenInNewIcon />}
>
                        Open
</Button>
<IconButton edge="end" aria-label="delete" onClick={() => handleDeleteConfirm(table.id)}>
<DeleteIcon color="error" />
</IconButton>
</Box>
                  }
                  sx={{ py: 2 }}
>
<ListItemText
                    primary={
<Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {table.name}
</Typography>
                    }
                    secondary={
                      `${table.rows} rows, ${table.cols} cols • Updated ${new Date(
                        table.updatedAt
                      ).toLocaleString()}`
                    }
                  />
</ListItem>
</Paper>
            ))
          )}
</List>
      )}
 
      {/* Confirmation Dialog for Delete */}
<Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        aria-labelledby="alert-dialog-title"
>
<DialogTitle id="alert-dialog-title">{"Confirm Deletion"}</DialogTitle>
<Box sx={{ p: 3 }}>
<Typography>
                Are you sure you want to delete this table? This action cannot be undone.
</Typography>
</Box>
<DialogActions>
<Button onClick={() => setOpenDialog(false)} color="primary">
            Cancel
</Button>
<Button onClick={handleDelete} color="error" autoFocus variant="contained">
            Delete
</Button>
</DialogActions>
</Dialog>
</Container>
  );
}