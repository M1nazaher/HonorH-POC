import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  ScrollView,
  TextInput,
  Pressable,
  TouchableOpacity,
} from 'react-native';
import { Task } from '../types/study';

interface SurveyFormProps {
  task: Task;
  visible: boolean;
  onClose: () => void;
  onSubmit: (taskId: string) => void;
}

export default function SurveyForm({ task, visible, onClose, onSubmit }: SurveyFormProps) {
  const [answers, setAnswers] = useState<{ [key: string]: string }>({});

  // Default survey questions based on survey type
  const getSurveyQuestions = () => {
    if (task.metadata?.surveyId === 'mid-study-survey') {
      return [
        {
          id: 'q1',
          question: 'How would you rate your overall health this week?',
          type: 'scale',
          options: ['1 - Poor', '2', '3', '4', '5 - Excellent'],
        },
        {
          id: 'q2',
          question: 'Have you experienced any side effects?',
          type: 'yesno',
        },
        {
          id: 'q3',
          question: 'How many days did you meet your step goal this week?',
          type: 'text',
        },
        {
          id: 'q4',
          question: 'I have been following my exercise routine regularly.',
          type: 'truefalse',
        },
        {
          id: 'q5',
          question: 'I have noticed improvements in my energy levels.',
          type: 'truefalse',
        },
        {
          id: 'q6',
          question: 'I have been experiencing any pain or discomfort during activities.',
          type: 'truefalse',
        },
        {
          id: 'q7',
          question: 'I have been sleeping well this week.',
          type: 'truefalse',
        },
        {
          id: 'q8',
          question: 'I have been maintaining a consistent daily routine.',
          type: 'truefalse',
        },
        {
          id: 'q9',
          question: 'Any additional comments or concerns?',
          type: 'textarea',
        },
      ];
    }
    // Default questions for baseline or other surveys
    return [
      {
        id: 'q1',
        question: 'How would you rate your current health status?',
        type: 'scale',
        options: ['1 - Poor', '2', '3', '4', '5 - Excellent'],
      },
      {
        id: 'q2',
        question: 'Do you have any existing medical conditions?',
        type: 'yesno',
      },
      {
        id: 'q3',
        question: 'I am currently taking any medications.',
        type: 'truefalse',
      },
      {
        id: 'q4',
        question: 'I have a history of cardiovascular disease in my family.',
        type: 'truefalse',
      },
      {
        id: 'q5',
        question: 'I engage in regular physical activity.',
        type: 'truefalse',
      },
      {
        id: 'q6',
        question: 'I maintain a balanced diet.',
        type: 'truefalse',
      },
      {
        id: 'q7',
        question: 'I have been diagnosed with high blood pressure.',
        type: 'truefalse',
      },
      {
        id: 'q8',
        question: 'Please describe your current activity level:',
        type: 'textarea',
      },
    ];
  };

  const questions = getSurveyQuestions();

  // Reset answers when modal opens/closes
  useEffect(() => {
    if (visible) {
      setAnswers({});
    }
  }, [visible]);

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = () => {
    // Validate that all questions are answered
    const allAnswered = questions.every((q) => answers[q.id]);
    if (!allAnswered) {
      alert('Please answer all questions before submitting.');
      return;
    }

    // Submit the survey
    onSubmit(task.id);
    setAnswers({});
    onClose();
  };

  const renderQuestion = (question: typeof questions[0]) => {
    switch (question.type) {
      case 'scale':
        return (
          <View style={styles.scaleContainer}>
            {question.options?.map((option, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.scaleOption,
                  answers[question.id] === option && styles.scaleOptionSelected,
                ]}
                onPress={() => handleAnswerChange(question.id, option)}
              >
                <Text
                  style={[
                    styles.scaleOptionText,
                    answers[question.id] === option && styles.scaleOptionTextSelected,
                  ]}
                >
                  {index + 1}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 'yesno':
        return (
          <View style={styles.yesNoContainer}>
            <TouchableOpacity
              style={[
                styles.yesNoButton,
                answers[question.id] === 'yes' && styles.yesNoButtonSelected,
              ]}
              onPress={() => handleAnswerChange(question.id, 'yes')}
            >
              <Text
                style={[
                  styles.yesNoButtonText,
                  answers[question.id] === 'yes' && styles.yesNoButtonTextSelected,
                ]}
              >
                Yes
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.yesNoButton,
                answers[question.id] === 'no' && styles.yesNoButtonSelected,
              ]}
              onPress={() => handleAnswerChange(question.id, 'no')}
            >
              <Text
                style={[
                  styles.yesNoButtonText,
                  answers[question.id] === 'no' && styles.yesNoButtonTextSelected,
                ]}
              >
                No
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 'truefalse':
        return (
          <View style={styles.trueFalseContainer}>
            <TouchableOpacity
              style={[
                styles.trueFalseButton,
                answers[question.id] === 'true' && styles.trueFalseButtonSelected,
              ]}
              onPress={() => handleAnswerChange(question.id, 'true')}
            >
              <Text
                style={[
                  styles.trueFalseButtonText,
                  answers[question.id] === 'true' && styles.trueFalseButtonTextSelected,
                ]}
              >
                True
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.trueFalseButton,
                answers[question.id] === 'false' && styles.trueFalseButtonSelected,
              ]}
              onPress={() => handleAnswerChange(question.id, 'false')}
            >
              <Text
                style={[
                  styles.trueFalseButtonText,
                  answers[question.id] === 'false' && styles.trueFalseButtonTextSelected,
                ]}
              >
                False
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 'textarea':
        return (
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={4}
            placeholder="Enter your answer..."
            placeholderTextColor="#666"
            value={answers[question.id] || ''}
            onChangeText={(text) => handleAnswerChange(question.id, text)}
          />
        );

      case 'text':
      default:
        return (
          <TextInput
            style={styles.textInput}
            placeholder="Enter your answer..."
            placeholderTextColor="#666"
            value={answers[question.id] || ''}
            onChangeText={(text) => handleAnswerChange(question.id, text)}
          />
        );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{task.title}</Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </Pressable>
          </View>

          {task.description && (
            <Text style={styles.modalDescription}>{task.description}</Text>
          )}

          <ScrollView 
            style={styles.questionsContainer} 
            contentContainerStyle={styles.questionsContent}
            showsVerticalScrollIndicator={true}
          >
            {questions.length > 0 ? (
              questions.map((question, index) => (
                <View key={question.id} style={styles.questionContainer}>
                  <Text style={styles.questionText}>
                    {index + 1}. {question.question}
                  </Text>
                  {renderQuestion(question)}
                </View>
              ))
            ) : (
              <Text style={styles.noQuestionsText}>No questions available</Text>
            )}
          </ScrollView>

          <View style={styles.modalFooter}>
            <Pressable style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.submitButton} onPress={handleSubmit}>
              <Text style={styles.submitButtonText}>Submit Survey</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '90%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalDescription: {
    fontSize: 14,
    color: '#A0A0A0',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },
  questionsContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  questionsContent: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  questionContainer: {
    marginBottom: 24,
  },
  noQuestionsText: {
    color: '#A0A0A0',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 40,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  scaleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  scaleOption: {
    flex: 1,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  scaleOptionSelected: {
    backgroundColor: '#4A9EFF',
    borderColor: '#4A9EFF',
  },
  scaleOptionText: {
    color: '#A0A0A0',
    fontSize: 16,
    fontWeight: '600',
  },
  scaleOptionTextSelected: {
    color: '#FFFFFF',
  },
  yesNoContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  yesNoButton: {
    flex: 1,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  yesNoButtonSelected: {
    backgroundColor: '#4A9EFF',
    borderColor: '#4A9EFF',
  },
  yesNoButtonText: {
    color: '#A0A0A0',
    fontSize: 16,
    fontWeight: '600',
  },
  yesNoButtonTextSelected: {
    color: '#FFFFFF',
  },
  trueFalseContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  trueFalseButton: {
    flex: 1,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  trueFalseButtonSelected: {
    backgroundColor: '#4A9EFF',
    borderColor: '#4A9EFF',
  },
  trueFalseButtonText: {
    color: '#A0A0A0',
    fontSize: 16,
    fontWeight: '600',
  },
  trueFalseButtonTextSelected: {
    color: '#FFFFFF',
  },
  textInput: {
    backgroundColor: '#2C2C2E',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#3C3C3E',
  },
  textArea: {
    backgroundColor: '#2C2C2E',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#3C3C3E',
    textAlignVertical: 'top',
    minHeight: 100,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
  },
  cancelButton: {
    flex: 1,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#4A9EFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
