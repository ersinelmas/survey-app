import { useState } from 'react';
import { IconButton, InputAdornment, TextField, type TextFieldProps } from '@mui/material';
import { VisibilityOffOutlined, VisibilityOutlined } from '@mui/icons-material';

type PasswordFieldProps = Omit<TextFieldProps, 'type'>;

function PasswordField({ slotProps, ...rest }: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);

    return (
        <TextField
            {...rest}
            type={visible ? 'text' : 'password'}
            slotProps={{
                ...slotProps,
                input: {
                    ...slotProps?.input,
                    endAdornment: (
                        <InputAdornment position="end">
                            <IconButton
                                aria-label={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}
                                onClick={() => setVisible((prev) => !prev)}
                                onMouseDown={(e) => e.preventDefault()}
                                edge="end"
                                size="small"
                            >
                                {visible ? <VisibilityOffOutlined fontSize="small" /> : <VisibilityOutlined fontSize="small" />}
                            </IconButton>
                        </InputAdornment>
                    ),
                },
            }}
        />
    );
}

export default PasswordField;
