import {
    alpha, Box, Button, Checkbox, Chip, FormControl, FormControlLabel, FormGroup, FormLabel, Paper,
    Radio, RadioGroup, TextField, Typography, useTheme,
} from '@mui/material';
import { CheckCircleOutlined, ErrorOutlined } from '@mui/icons-material';
import type { QuestionType } from '../types/question';
import type { SurveyFillQuestion } from '../types/surveyFilling';
import { isQuestionAnswered, MAX_FREETEXT_LENGTH, type QuestionAnswer } from '../utils/surveyFillingUtils';
import { fontFamilyMono } from '../theme';

interface SurveyQuestionInputProps {
    question: SurveyFillQuestion;
    index: number;
    totalQuestions?: number;
    missing?: boolean;
    answer: QuestionAnswer | undefined;
    onSingleChoiceChange: (questionId: string, optionId: string) => void;
    onMultipleChoiceChange: (questionId: string, optionId: string, checked: boolean) => void;
    onTextChange: (questionId: string, text: string) => void;
    onClearAnswer?: (questionId: string) => void;
}

const QUESTION_TYPE_HINTS: Record<QuestionType, string> = {
    SingleChoice: 'Tek seçim',
    MultipleChoice: 'Birden fazla seçilebilir',
    FreeText: 'Açık uçlu',
};

function SurveyQuestionInput({
    question,
    index,
    totalQuestions,
    missing = false,
    answer,
    onSingleChoiceChange,
    onMultipleChoiceChange,
    onTextChange,
    onClearAnswer,
}: SurveyQuestionInputProps) {
    const theme = useTheme();
    const labelId = `question-label-${question.questionId}`;
    const errorId = `question-error-${question.questionId}`;
    const textValue = answer?.text ?? '';
    const answered = isQuestionAnswered(question, answer);

    const stepBadge = totalQuestions
        ? `${String(index + 1).padStart(2, '0')} / ${String(totalQuestions).padStart(2, '0')}`
        : String(index + 1).padStart(2, '0');

    const getOptionCardSx = (selected: boolean) => ({
        width: '100%',
        m: 0,
        mb: 1,
        px: 1.5,
        py: 0.75,
        minHeight: 46,
        borderRadius: 2,
        border: '1px solid',
        borderColor: selected ? 'secondary.main' : 'divider',
        bgcolor: selected
            ? alpha(theme.palette.secondary.main, theme.palette.mode === 'dark' ? 0.14 : 0.07)
            : 'transparent',
        transition: 'border-color 0.15s ease, background-color 0.15s ease',
        '&:hover': {
            borderColor: selected ? 'secondary.main' : 'primary.light',
            bgcolor: selected
                ? alpha(theme.palette.secondary.main, theme.palette.mode === 'dark' ? 0.18 : 0.1)
                : alpha(theme.palette.action.hover, 0.5),
        },
        '&:last-of-type': {
            mb: 0,
        },
    });

    return (
        <Paper
            id={`question-card-${question.questionId}`}
            sx={{
                p: { xs: 2.25, sm: 3 },
                mb: 2.5,
                borderRadius: 2.5,
                borderColor: missing ? 'error.main' : answered ? alpha(theme.palette.secondary.main, 0.5) : 'divider',
                transition: 'border-color 0.18s ease',
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    mb: 1.5,
                    flexWrap: 'wrap',
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography
                        component="span"
                        sx={{
                            fontFamily: fontFamilyMono,
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            px: 1,
                            py: 0.25,
                            borderRadius: 1,
                            bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.16 : 0.08),
                            color: 'primary.main',
                        }}
                    >
                        {stepBadge}
                    </Typography>
                    <Chip
                        label={QUESTION_TYPE_HINTS[question.type]}
                        size="small"
                        variant="outlined"
                        sx={{ height: 22, fontSize: '0.7rem' }}
                    />
                    <Chip
                        label={question.isRequired ? 'Zorunlu' : 'Opsiyonel'}
                        size="small"
                        variant="outlined"
                        color={question.isRequired ? 'primary' : 'default'}
                        sx={{
                            height: 22,
                            fontSize: '0.7rem',
                            color: question.isRequired ? 'primary.main' : 'text.secondary',
                        }}
                    />
                </Box>
                {answered && (
                    <CheckCircleOutlined
                        sx={{ fontSize: 18, color: 'secondary.main' }}
                        aria-label="Cevaplandı"
                    />
                )}
            </Box>

            <FormControl component="fieldset" fullWidth error={missing}>
                <FormLabel
                    component="legend"
                    id={labelId}
                    sx={{
                        fontSize: '1rem',
                        fontWeight: 600,
                        color: 'text.primary',
                        mb: 1.75,
                        '&.Mui-focused': { color: 'text.primary' },
                    }}
                >
                    {question.text}
                </FormLabel>

                {question.type === 'SingleChoice' && (
                    <>
                        <RadioGroup
                            aria-labelledby={labelId}
                            aria-describedby={missing ? errorId : undefined}
                            value={answer?.optionIds[0] ?? ''}
                            onChange={(e) => onSingleChoiceChange(question.questionId, e.target.value)}
                        >
                            {question.options.map((option) => {
                                const selected = answer?.optionIds[0] === option.optionId;
                                return (
                                    <FormControlLabel
                                        key={option.optionId}
                                        value={option.optionId}
                                        control={<Radio color="secondary" size="small" sx={{ mr: 0.5 }} />}
                                        label={option.text}
                                        sx={getOptionCardSx(selected)}
                                    />
                                );
                            })}
                        </RadioGroup>
                        {!question.isRequired && (answer?.optionIds.length ?? 0) > 0 && onClearAnswer && (
                            <Box sx={{ mt: 1, display: 'flex', justifyContent: 'flex-end' }}>
                                <Button size="small" variant="text" onClick={() => onClearAnswer(question.questionId)}>
                                    Seçimi temizle
                                </Button>
                            </Box>
                        )}
                    </>
                )}

                {question.type === 'MultipleChoice' && (
                    <FormGroup
                        aria-labelledby={labelId}
                        aria-describedby={missing ? errorId : undefined}
                    >
                        {question.options.map((option) => {
                            const selected = answer?.optionIds.includes(option.optionId) ?? false;
                            return (
                                <FormControlLabel
                                    key={option.optionId}
                                    control={
                                        <Checkbox
                                            color="secondary"
                                            size="small"
                                            sx={{ mr: 0.5 }}
                                            checked={selected}
                                            onChange={(e) =>
                                                onMultipleChoiceChange(question.questionId, option.optionId, e.target.checked)
                                            }
                                        />
                                    }
                                    label={option.text}
                                    sx={getOptionCardSx(selected)}
                                />
                            );
                        })}
                    </FormGroup>
                )}

                {question.type === 'FreeText' && (
                    <Box>
                        <TextField
                            multiline
                            minRows={3}
                            fullWidth
                            placeholder="Cevabınızı buraya yazın..."
                            value={textValue}
                            error={missing}
                            onChange={(e) => onTextChange(question.questionId, e.target.value)}
                            slotProps={{
                                htmlInput: {
                                    maxLength: MAX_FREETEXT_LENGTH,
                                    'aria-labelledby': labelId,
                                    'aria-describedby': missing ? errorId : undefined,
                                },
                            }}
                        />
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                                display: 'block',
                                textAlign: 'right',
                                mt: 0.75,
                                fontFamily: fontFamilyMono,
                            }}
                        >
                            {textValue.length} / {MAX_FREETEXT_LENGTH}
                        </Typography>
                    </Box>
                )}

                {missing && (
                    <Box
                        id={errorId}
                        role="alert"
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.75,
                            mt: 1.5,
                            color: 'error.main',
                        }}
                    >
                        <ErrorOutlined sx={{ fontSize: 16 }} />
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                            Bu soruyu yanıtlamanız gerekiyor.
                        </Typography>
                    </Box>
                )}
            </FormControl>
        </Paper>
    );
}

export default SurveyQuestionInput;
