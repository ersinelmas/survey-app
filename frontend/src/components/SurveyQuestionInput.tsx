import {
    Checkbox, FormControl, FormControlLabel, FormGroup, FormLabel, Paper, Radio, RadioGroup, TextField,
} from '@mui/material';
import type { SurveyFillQuestion } from '../types/surveyFilling';
import { MAX_FREETEXT_LENGTH, type QuestionAnswer } from '../utils/surveyFillingUtils';

interface SurveyQuestionInputProps {
    question: SurveyFillQuestion;
    index: number;
    answer: QuestionAnswer | undefined;
    onSingleChoiceChange: (questionId: string, optionId: string) => void;
    onMultipleChoiceChange: (questionId: string, optionId: string, checked: boolean) => void;
    onTextChange: (questionId: string, text: string) => void;
}

function SurveyQuestionInput({
    question,
    index,
    answer,
    onSingleChoiceChange,
    onMultipleChoiceChange,
    onTextChange,
}: SurveyQuestionInputProps) {
    const labelId = `question-label-${question.questionId}`;
    const textValue = answer?.text ?? '';

    return (
        <Paper sx={{ p: 2, mb: 2 }}>
            <FormControl component="fieldset" fullWidth>
                <FormLabel component="legend" id={labelId}>
                    {index + 1}. {question.text}
                </FormLabel>

                {question.type === 'SingleChoice' && (
                    <RadioGroup
                        aria-labelledby={labelId}
                        value={answer?.optionIds[0] ?? ''}
                        onChange={(e) => onSingleChoiceChange(question.questionId, e.target.value)}
                    >
                        {question.options.map((option) => (
                            <FormControlLabel
                                key={option.optionId}
                                value={option.optionId}
                                control={<Radio />}
                                label={option.text}
                            />
                        ))}
                    </RadioGroup>
                )}

                {question.type === 'MultipleChoice' && (
                    <FormGroup aria-labelledby={labelId}>
                        {question.options.map((option) => (
                            <FormControlLabel
                                key={option.optionId}
                                control={
                                    <Checkbox
                                        checked={answer?.optionIds.includes(option.optionId) ?? false}
                                        onChange={(e) =>
                                            onMultipleChoiceChange(question.questionId, option.optionId, e.target.checked)
                                        }
                                    />
                                }
                                label={option.text}
                            />
                        ))}
                    </FormGroup>
                )}

                {question.type === 'FreeText' && (
                    <TextField
                        multiline
                        minRows={2}
                        sx={{ mt: 1 }}
                        value={textValue}
                        onChange={(e) => onTextChange(question.questionId, e.target.value)}
                        slotProps={{
                            htmlInput: {
                                maxLength: MAX_FREETEXT_LENGTH,
                                'aria-labelledby': labelId,
                            },
                        }}
                        helperText={`${textValue.length} / ${MAX_FREETEXT_LENGTH}`}
                    />
                )}
            </FormControl>
        </Paper>
    );
}

export default SurveyQuestionInput;
