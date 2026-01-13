// WorkOrderForm.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import * as ImagePicker from 'react-native-image-picker';
import { updateWorkOrder } from '../api/workOrderApi'; // Import the API function

const WorkOrderForm = ({ route, navigation }) => {
  const { workOrder } = route.params;
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [imageUri, setImageUri] = useState(null);

  const SHOW_AUTO_FIELDS = false; // toggle if needed later

  
  // Form state
  const [formData, setFormData] = useState({
    technicianName: '',
    repairWorkDone: '',
    partsReplaced: '',
    laborHours: '',
    partsCost: '',
    totalCost: '',
  });

  const [errors, setErrors] = useState({});

  // Initialize form with existing data if available
  useEffect(() => {
    if (workOrder) {
      setFormData({
        technicianName: workOrder.technician || '',
        repairWorkDone: workOrder.repair_work_done || '',
        partsReplaced: workOrder.parts_replaced || '',
        laborHours: workOrder.labor_hours || '',
        partsCost: workOrder.parts_cost || '',
        totalCost: workOrder.total_cost || '',
      });
      
      // If there's already a photo, show it
      if (workOrder.photos && workOrder.photos !== '/media/%5B%5D' && workOrder.photos !== 'None') {
        setImageUri(workOrder.photos);
      }
    }
  }, [workOrder]);

  const removeEmojis = (text) => {
  if (!text) return text;
  
  // Comprehensive regex covering all emoji ranges
  const emojiRegex = /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu;
  
  // Fallback for environments that don't support Unicode property escapes
  if (emojiRegex.test(text)) {
    return text.replace(emojiRegex, '');
  }
  
  // Alternative regex pattern for broader compatibility
  const altEmojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}\u{200D}\u{FE0F}]/gu;
  return text.replace(altEmojiRegex, '');
};


  const sanitizeNumberInput = (value) => {
  return value
    .replace(/[^0-9.]/g, '')   // remove everything except numbers and dot
    .replace(/(\..*)\./g, '$1'); // allow only one dot
};

const sanitizeNameInput = (value) => {
  const withoutEmojis = removeEmojis(value);
  return withoutEmojis.replace(/[^A-Za-z\s]/g, '');
};



  // Validation functions
  const validateTechnicianName = (name) => {
    const nameRegex = /^[A-Za-z\s]+$/;
    if (!name.trim()) {
      return 'Technician name is required';
    }
    if (!nameRegex.test(name)) {
      return 'Only letters and spaces are allowed';
    }
    if (name.length < 2) {
      return 'Name must be at least 2 characters';
    }
    return '';
  };

  const validateNumberField = (value, fieldName) => {
    if (!value.trim()) {
      return `${fieldName} is required`;
    }
    const numberRegex = /^\d+(\.\d{1,2})?$/;
    if (!numberRegex.test(value)) {
      return 'Please enter a valid number (e.g., 10 or 10.50)';
    }
    if (parseFloat(value) < 0) {
      return `${fieldName} cannot be negative`;
    }
    return '';
  };

  const validateRequiredField = (value, fieldName) => {
  if (!value.trim()) {
    return `${fieldName} is required`;
  }
  
  // Check for emojis
  const emojiRegex = /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu;
  const altEmojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}\u{200D}\u{FE0F}]/gu;
  
  if (emojiRegex.test(value) || altEmojiRegex.test(value)) {
    return `${fieldName} should not contain emojis`;
  }
  
  return '';
};

const validateOptionalField = (value, fieldName) => {
  if (!value.trim()) {
    return ''; // Empty is allowed for optional fields
  }
  
  // Check for emojis if field has content
  const emojiRegex = /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu;
  const altEmojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}\u{200D}\u{FE0F}]/gu;
  
  if (emojiRegex.test(value) || altEmojiRegex.test(value)) {
    return `${fieldName} should not contain emojis`;
  }
  
  return '';
};
  // Handle form input changes
  const handleInputChange = (field, value) => {
  // Remove emojis for specific text fields
  if (field === 'repairWorkDone' || field === 'partsReplaced' || field === 'technicianName') {
    const cleanedValue = removeEmojis(value);
    setFormData(prev => ({
      ...prev,
      [field]: cleanedValue
    }));
  } else {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  }
  
  // Clear error for this field
  if (errors[field]) {
    setErrors(prev => ({
      ...prev,
      [field]: ''
    }));
  }
};

  // Handle image picker
  const handleImagePick = () => {
    const options = {
      title: 'Select Work Order Photo',
      storageOptions: {
        skipBackup: true,
        path: 'images',
      },
      maxWidth: 800,
      maxHeight: 800,
      quality: 0.8,
    };

    ImagePicker.launchImageLibrary(options, (response) => {
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.error) {
        console.log('ImagePicker Error: ', response.error);
        Alert.alert('Error', 'Failed to pick image');
      } else if (response.assets && response.assets[0]) {
        const selectedImage = response.assets[0];
        setImage(selectedImage);
        setImageUri(selectedImage.uri);
      }
    });
  };

  // Format date to YYYY-MM-DD
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Handle form submission
  const handleSubmit = async () => {
  // Validate all fields
  const newErrors = {};
  
  // Validate technician name
  const technicianError = validateTechnicianName(formData.technicianName);
  if (technicianError) newErrors.technicianName = technicianError;
  
  // Validate repair work done with emoji check
  const repairError = validateRequiredField(formData.repairWorkDone, 'Repair work done');
  if (repairError) newErrors.repairWorkDone = repairError;
  
  // Validate parts replaced with emoji check (optional field)
  if (formData.partsReplaced.trim()) {
    const partsReplacedError = validateOptionalField(formData.partsReplaced, 'Parts replaced');
    if (partsReplacedError) newErrors.partsReplaced = partsReplacedError;
  }
  
  // Validate labor hours
  const laborError = validateNumberField(formData.laborHours, 'Labor hours');
  if (laborError) newErrors.laborHours = laborError;
  
  // Validate parts cost (optional but must be valid number if provided)
  if (formData.partsCost.trim()) {
    const partsCostError = validateNumberField(formData.partsCost, 'Parts cost');
    if (partsCostError) newErrors.partsCost = partsCostError;
  }
  
  // Validate total cost
  const totalCostError = validateNumberField(formData.totalCost, 'Total cost');
  if (totalCostError) newErrors.totalCost = totalCostError;
  
  // If there are errors, display them
  if (Object.keys(newErrors).length > 0) {
    setErrors(newErrors);
    
    // Find the first error to show in alert
    const firstErrorKey = Object.keys(newErrors)[0];
    const firstErrorMessage = newErrors[firstErrorKey];
    
    Alert.alert('Validation Error', firstErrorMessage);
    return;
  }
  
  // Confirm submission
  Alert.alert(
    'Confirm Submission',
    'Are you sure you want to submit this work order? This will change the status to "Completed".',
    [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Submit',
        onPress: submitToApi,
      },
    ]
  );
};

  // Submit data to API
  const submitToApi = async () => {
    setLoading(true);
    
    try {
      // Get today's date
      const todayDate = getTodayDate();
      
      // Prepare submission data according to API requirements
      const submissionData = {
        technician: formData.technicianName.trim(),
        repair_work_done: formData.repairWorkDone.trim(),
        parts_replaced: formData.partsReplaced.trim() || '',
        labor_hours: formData.laborHours.trim(),
        parts_cost: formData.partsCost.trim() || "0.00",
        total_cost: formData.totalCost.trim(),
        completion_date: todayDate, // Today's date in YYYY-MM-DD format
        status: 'Completed', // Update status to Completed
      };

      console.log('Submitting work order data:', submissionData);
      console.log('Today\'s date:', todayDate);
      console.log('Work Order ID:', workOrder.id);
      
      // Call the updateWorkOrder API
      const response = await updateWorkOrder(workOrder.work_order_id, submissionData);
      
      console.log('Work order updated successfully:', response);
      
      Alert.alert(
        'Success!',
        `Work order ${response.work_order_id} has been updated successfully.\n\nCompletion Date: ${todayDate}\nStatus: Completed`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate back to dashboard
              navigation.goBack();
            }
          }
        ]
      );
      
    } catch (error) {
      console.error('Error submitting work order:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url,
        method: error.config?.method,
      });
      
      // Handle specific error cases
      let errorMessage = 'Failed to update work order. Please try again.';
      
      if (error.response) {
        // Server responded with error status
        if (error.response.status === 404) {
          errorMessage = 'Work order not found (404). Please check:\n1. Work order ID is correct\n2. API endpoint is correct\n3. You have permission to update';
        } else if (error.response.status === 400) {
          errorMessage = 'Invalid data submitted. Please check your inputs.';
          const serverError = error.response.data;
          if (typeof serverError === 'object') {
            const errorMessages = [];
            for (const [field, messages] of Object.entries(serverError)) {
              errorMessages.push(`${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`);
            }
            if (errorMessages.length > 0) {
              errorMessage = 'Validation Errors:\n' + errorMessages.join('\n');
            }
          }
        } else {
          errorMessage = `Server error: ${error.response.status}`;
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your connection and try again.';
      }
      
      Alert.alert('Submission Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Icon name="arrow-back" size={24} color="#3B82F6" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Update Work Order</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Work Order Info Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>
              {workOrder.work_order_id || `WO-${workOrder.id}`}
            </Text>
            <View style={styles.infoRow}>
              <Icon name="build" size={16} color="#6B7280" />
              <Text style={styles.infoText}>Asset: {workOrder.asset}</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="report-problem" size={16} color="#6B7280" />
              <Text style={styles.infoText}>Issue: {workOrder.reported_issue || 'Not specified'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="category" size={16} color="#6B7280" />
              <Text style={styles.infoText}>Work Type: {workOrder.work_type}</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="flag" size={16} color="#6B7280" />
              <Text style={styles.infoText}>Priority: {workOrder.priority}</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="calendar-today" size={16} color="#6B7280" />
              <Text style={styles.infoText}>Report Date: {workOrder.report_date}</Text>
            </View>
          </View>

          {/* Auto-filled Info */}
          {SHOW_AUTO_FIELDS && (
          <View style={styles.autoInfoCard}>
            <Text style={styles.autoInfoTitle}>Automatically Set Fields</Text>
            <View style={styles.autoInfoRow}>
              <Icon name="event-available" size={16} color="#10B981" />
              <Text style={styles.autoInfoText}>Completion Date: <Text style={styles.autoInfoValue}>{getTodayDate()}</Text></Text>
            </View>
            <View style={styles.autoInfoRow}>
              <Icon name="check-circle" size={16} color="#10B981" />
              <Text style={styles.autoInfoText}>Status: <Text style={styles.autoInfoValue}>Completed</Text></Text>
            </View>
          </View>
            )}
          {/* Form */}
          <View style={styles.formContainer}>
            {/* Technician Name */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                Technician Name <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.technicianName && styles.inputError]}
                value={formData.technicianName}
                onChangeText={(value) => handleInputChange('technicianName', sanitizeNameInput(value))}
                placeholder="Enter technician name"
                placeholderTextColor="#9CA3AF"
                editable={!loading}
              />
              {errors.technicianName ? (
                <Text style={styles.errorText}>{errors.technicianName}</Text>
              ) : (
                <Text style={styles.helperText}>Only letters and spaces allowed</Text>
              )}
            </View>

            {/* Repair Work Done */}
            <View style={styles.inputContainer}>
                <Text style={styles.label}>
                  Repair Work Done <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={[styles.textArea, errors.repairWorkDone && styles.inputError]}
                  value={formData.repairWorkDone}
                  onChangeText={(value) => handleInputChange('repairWorkDone', value)}
                  placeholder="Describe the repair work done"
                  placeholderTextColor="#9CA3AF"
                  multiline
                  numberOfLines={4}
                  editable={!loading}
                />
                {errors.repairWorkDone ? (
                  <Text style={styles.errorText}>{errors.repairWorkDone}</Text>
                ) : (
                  <Text style={styles.helperText}>No emojis allowed in this field</Text>
                )}
              </View>

            {/* Parts Replaced (Optional) */}
            <View style={styles.inputContainer}>
                <Text style={styles.label}>Parts Replaced (Optional)</Text>
                <TextInput
                  style={[styles.input, errors.partsReplaced && styles.inputError]}
                  value={formData.partsReplaced}
                  onChangeText={(value) => handleInputChange('partsReplaced', value)}
                  placeholder="List any parts replaced"
                  placeholderTextColor="#9CA3AF"
                  editable={!loading}
                />
                {errors.partsReplaced && (
                  <Text style={styles.errorText}>{errors.partsReplaced}</Text>
                )}
              </View>

            {/* Labor Hours */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                Labor Hours <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.laborHours && styles.inputError]}
                value={formData.laborHours}
                onChangeText={(value) => handleInputChange('laborHours', sanitizeNumberInput(value))}
                placeholder="e.g., 8.00"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                editable={!loading}
              />
              {errors.laborHours ? (
                <Text style={styles.errorText}>{errors.laborHours}</Text>
              ) : (
                <Text style={styles.helperText}>Enter hours in decimal format (e.g., 8.50)</Text>
              )}
            </View>

            {/* Parts Cost */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Parts Cost (Optional)</Text>
              <TextInput
                style={[styles.input, errors.partsCost && styles.inputError]}
                value={formData.partsCost}
                onChangeText={(value) => handleInputChange('partsCost', sanitizeNumberInput(value))}
                placeholder="e.g., 1200.00"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                editable={!loading}
              />
              {errors.partsCost && (
                <Text style={styles.errorText}>{errors.partsCost}</Text>
              )}
            </View>

            {/* Total Cost */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                Total Cost <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.totalCost && styles.inputError]}
                value={formData.totalCost}
                onChangeText={(value) => handleInputChange('totalCost', sanitizeNumberInput(value))}
                placeholder="e.g., 1900.00"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                editable={!loading}
              />
              {errors.totalCost ? (
                <Text style={styles.errorText}>{errors.totalCost}</Text>
              ) : (
                <Text style={styles.helperText}>Enter amount in decimal format</Text>
              )}
            </View>

            {/* Image Upload */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Upload Photo (Optional)</Text>
              <TouchableOpacity
                style={styles.imageUploadButton}
                onPress={handleImagePick}
                disabled={loading}
              >
                <Icon name="photo-camera" size={24} color="#3B82F6" />
                <Text style={styles.imageUploadText}>
                  {imageUri ? 'Change Photo' : 'Select Photo'}
                </Text>
              </TouchableOpacity>
              
              {imageUri && (
                <View style={styles.imagePreview}>
                  <Image
                    source={{ uri: imageUri }}
                    style={styles.previewImage}
                    resizeMode="cover"
                  />
                  <Text style={styles.imageNote}>
                    Note: Image will be uploaded with the work order
                  </Text>
                </View>
              )}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Icon name="check-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.submitButtonText}>Submit Work Order</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Status Note */}
            <View style={styles.noteContainer}>
              <Icon name="info" size={16} color="#6B7280" />
              <Text style={styles.noteText}>
                Submitting will automatically set completion date to today and change status to "Completed"
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  infoCardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
  },
  autoInfoCard: {
    backgroundColor: '#F0FDF4',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  autoInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#065F46',
    marginBottom: 12,
  },
  autoInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  autoInfoText: {
    fontSize: 14,
    color: '#065F46',
    marginLeft: 8,
    flex: 1,
  },
  autoInfoValue: {
    fontWeight: '600',
  },
  formContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  textArea: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
    height: 100,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  imageUploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 16,
  },
  imageUploadText: {
    fontSize: 16,
    color: '#3B82F6',
    fontWeight: '500',
    marginLeft: 8,
  },
  imagePreview: {
    marginTop: 12,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  previewImage: {
    width: 200,
    height: 150,
    borderRadius: 8,
    marginBottom: 8,
  },
  imageNote: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  submitButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  noteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  noteText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
  },
});

export default WorkOrderForm;