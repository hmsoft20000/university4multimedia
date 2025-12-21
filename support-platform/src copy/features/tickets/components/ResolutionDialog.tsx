import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, Button, 
  TextField, Typography, Alert 
} from '@mui/material';
import { CheckCircle } from '@mui/icons-material';

interface ResolutionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (notes: string) => void;
  isLoading?: boolean;
}

export const ResolutionDialog = ({ open, onClose, onSubmit, isLoading }: ResolutionDialogProps) => {
  const { t } = useTranslation();
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = () => {
    if (notes.trim().length < 10) {
      setError(true);
      return;
    }
    onSubmit(notes);
    setNotes(''); // تنظيف
    setError(false);
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle className="flex items-center gap-2 text-green-700">
        <CheckCircle /> {t('title_complete_ticket')}
      </DialogTitle>
      
      <DialogContent>
        <Alert severity="info" className="mb-4">
            {t('msg_resolution_mandatory')}
        </Alert>
        
        <Typography variant="subtitle2" className="mb-2">
            {t('label_resolution_notes')} <span className="text-red-500">*</span>
        </Typography>
        
        <TextField
            multiline
            rows={4}
            fullWidth
            placeholder={t('placeholder_resolution_notes')}
            value={notes}
            onChange={(e) => {
                setNotes(e.target.value);
                if(e.target.value.length >= 10) setError(false);
            }}
            error={error}
            helperText={error ? t('validation_resolution_min_length') : ''}
        />
      </DialogContent>
      
      <DialogActions className="p-4">
        <Button onClick={onClose} color="inherit" disabled={isLoading}>
            {t('btn_cancel')}
        </Button>
        <Button 
            onClick={handleSubmit} 
            variant="contained" 
            color="success"
            disabled={isLoading}
        >
            {t('btn_confirm_resolution')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};