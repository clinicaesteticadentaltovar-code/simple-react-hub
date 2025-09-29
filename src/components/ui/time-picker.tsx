import * as React from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { TextField } from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/es';

// Configure dayjs to use Spanish locale
dayjs.locale('es');

// Create a custom theme to match your app's styling
const customTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: 'hsl(var(--primary))',
    },
  },
  components: {
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            height: '32px',
            fontSize: '12px',
            borderRadius: '6px',
            minWidth: '120px',
            width: '100%',
            maxWidth: '160px',
            '& fieldset': {
              borderColor: 'hsl(var(--border))',
            },
            '&:hover fieldset': {
              borderColor: 'hsl(var(--border))',
            },
            '&.Mui-focused fieldset': {
              borderColor: 'hsl(var(--ring))',
              borderWidth: '2px',
            },
          },
          '& .MuiInputLabel-root': {
            fontSize: '12px',
            '&.Mui-focused': {
              color: 'hsl(var(--foreground))',
            },
          },
          '& .MuiInputBase-input': {
            color: 'hsl(var(--foreground))',
            backgroundColor: 'hsl(var(--background))',
            padding: '6px 8px',
          },
        },
      },
    },
  },
});

interface TimePickerProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
}

export function CustomTimePicker({
  value,
  onChange,
  placeholder = "Selecciona hora",
  className = "",
  disabled = false,
  error = false,
  helperText,
}: TimePickerProps) {
  const [timeValue, setTimeValue] = React.useState<Dayjs | null>(
    value ? dayjs(value, 'HH:mm') : null
  );

  React.useEffect(() => {
    if (value) {
      setTimeValue(dayjs(value, 'HH:mm'));
    } else {
      setTimeValue(null);
    }
  }, [value]);

  const handleTimeChange = (newValue: Dayjs | null) => {
    setTimeValue(newValue);
    if (newValue) {
      onChange(newValue.format('HH:mm'));
    } else {
      onChange(null);
    }
  };

  return (
    <ThemeProvider theme={customTheme}>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
        <TimePicker
          value={timeValue}
          onChange={handleTimeChange}
          disabled={disabled}
          minutesStep={15}
          slotProps={{
            textField: {
              placeholder,
              error,
              helperText,
              size: 'small',
              fullWidth: true,
              className: `time-picker-field ${className}`,
              variant: 'outlined',
            },
            openPickerButton: {
              color: 'primary',
            },
          }}
          ampm={false} // 24-hour format
          views={['hours', 'minutes']}
        />
      </LocalizationProvider>
    </ThemeProvider>
  );
}