import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Keyboard,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { siteReportStyles } from '../styles/siteReportStyles';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getProjects } from "../api/project"; 
import { getUser } from "../utils/token";
import { getLabourResources } from "../api/labourResourceApi";
import { getMilestones } from "../api/milestoneApi";
import { getInventoryItems } from "../api/inventoryService";
import DateTimePicker from '@react-native-community/datetimepicker';
import ModalDateTimePicker from 'react-native-modal-datetime-picker'; 
import Modal from 'react-native-modal'; 
import Geolocation from 'react-native-geolocation-service'
import { PermissionsAndroid } from 'react-native';
import { createSiteExecution } from "../api/siteExecutionApi";
import { Linking } from 'react-native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';

// Form sections in sequence
const FORM_SECTIONS = {
  PROJECT_SELECTION: 'PROJECT_SELECTION',
  DETAILS: 'DETAILS',
  LABOUR_USAGE: 'LABOUR_USAGE',
  EQUIPMENT_WEATHER: 'EQUIPMENT_WEATHER',
  COMPLIANCE: 'COMPLIANCE',
  LOCATION: 'LOCATION',
  PHOTO: 'PHOTO',
  REVIEW: 'REVIEW',
};

// Helper functions outside component (don't re-create on every render)
const formatLabourItemHelper = (item) => {
  const category = item.category?.category || 'Unknown';
  const subcategory = item.category?.subcategory || 'Unknown';
  const vendor = item.vendor || (item.is_company ? 'Company' : 'No Vendor');
  return `${category} - ${subcategory} (${vendor})`;
};

const formatDateTimeHelper = (dateTimeString) => {
  try {
    if (!dateTimeString) return '';
    
    if (dateTimeString.includes(' ')) {
      const [datePart, timePart] = dateTimeString.split(' ');
      const [year, month, day] = datePart.split('-').map(Number);
      const [hours, minutes] = timePart.split(':').map(Number);
      
      const formattedDate = `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`;
      
      // Format time in AM/PM
      let hour12 = hours % 12;
      if (hour12 === 0) hour12 = 12;
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const formattedTime = `${hour12}:${String(minutes).padStart(2, '0')} ${ampm}`;
      
      return `${formattedDate} ${formattedTime}`;
    }
    
    const date = new Date(dateTimeString);
    if (!isNaN(date.getTime())) {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      let hours = date.getHours();
      const minutes = String(date.getMinutes()).padStart(2, '0');
      
      // Format time in AM/PM
      let hour12 = hours % 12;
      if (hour12 === 0) hour12 = 12;
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const formattedTime = `${hour12}:${minutes} ${ampm}`;
      
      return `${day}-${month}-${year} ${formattedTime}`;
    }
    
    return dateTimeString;
  } catch (error) {
    return dateTimeString;
  }
};

const formatDateForStorageHelper = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

// Helper function to remove emojis
// Comprehensive emoji removal function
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

// Helper function to format time in AM/PM for display
const formatTimeAMPM = (timeString) => {
  if (!timeString) return '';
  
  try {
    const [hours, minutes] = timeString.split(':').map(Number);
    let hour12 = hours % 12;
    if (hour12 === 0) hour12 = 12;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    return `${hour12}:${String(minutes).padStart(2, '0')} ${ampm}`;
  } catch (error) {
    return timeString;
  }
};

const SiteReportForm = ({ navigation }) => {
  // Current active section
  const [activeSection, setActiveSection] = useState(FORM_SECTIONS.PROJECT_SELECTION);
  
  // Loading states
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [isLoadingLabour, setIsLoadingLabour] = useState(true);
  const [isLoadingMilestones, setIsLoadingMilestones] = useState(false);
  
  // State for project selection
  const [selectedProject, setSelectedProject] = useState(null);
  
  // State for form inputs
  const [supervisorId, setSupervisorId] = useState('');
  const [workCompleted, setWorkCompleted] = useState('');
  const [progress, setProgress] = useState('');
  const [weatherConditions, setWeatherConditions] = useState('');
  const [equipmentUsed, setEquipmentUsed] = useState('');
  const [safetyReport, setSafetyReport] = useState('');
  const [siteIssues, setSiteIssues] = useState(['']);

  const [photo, setPhoto] = useState(null);
  const [requestDate, setRequestDate] = useState('');
  const [status, setStatus] = useState('');
  const [selectedLabourTypes, setSelectedLabourTypes] = useState([]);
  const [showLabourDropdown, setShowLabourDropdown] = useState(false);
  const [labourEntries, setLabourEntries] = useState([]);
  const [showReview, setShowReview] = useState(true);
  
  // Milestone states
  const [milestones, setMilestones] = useState([]);
  const [selectedMilestone, setSelectedMilestone] = useState(null);
  const [showMilestoneDropdown, setShowMilestoneDropdown] = useState(false);

  // Date/Time picker states
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showModalDateTimePicker, setShowModalDateTimePicker] = useState(false);
  const [currentPickerDate, setCurrentPickerDate] = useState(new Date());
  const [currentPickerId, setCurrentPickerId] = useState(null);
  const [pickerMode, setPickerMode] = useState('date');

  // Material consumption states
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [filteredInventoryItems, setFilteredInventoryItems] = useState([]);
  const [materialSearchQuery, setMaterialSearchQuery] = useState('');
  const [selectedMaterialItem, setSelectedMaterialItem] = useState(null);
  const [materialQuantity, setMaterialQuantity] = useState('1');
  const [materialNotes, setMaterialNotes] = useState('');
  const [consumedMaterials, setConsumedMaterials] = useState([]);
  
  const [projects, setProjects] = useState([]);
  const [labourList, setLabourList] = useState([]);

  const [location, setLocation] = useState({
    latitude: null,
    longitude: null,
    accuracy: null,
    timestamp: null,
    error: '',
    loading: false,
    permission: 'prompt',
    address: null,
  });

  // State for auto requesting geo
  const [autoRequestedGeo, setAutoRequestedGeo] = useState(false);

  // Loading state for submission
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Refs for focus management
  const scrollViewRef = useRef(null);
  const materialQuantityRef = useRef(null);
  const materialNotesRef = useRef(null);
    // Add this ref near your other refs
  const materialListRef = useRef(null);

  // ========== MEMOIZED VALUES ==========
  const uniqueLabourOptions = useMemo(() => {
    if (!labourList || labourList.length === 0) return [];
    const seen = new Set();
    return labourList.filter(item => {
      const key = `${item.category?.category}-${item.category?.subcategory}-${item.vendor_name || (item.is_company ? 'company' : 'no-vendor')}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [labourList]);

  const editingLabourEntries = useMemo(() => 
    labourEntries.filter(entry => entry.isEditing), 
    [labourEntries]
  );

  const savedLabourEntries = useMemo(() => 
    labourEntries.filter(entry => !entry.isEditing), 
    [labourEntries]
  );

  const materialSummary = useMemo(() => {
    if (consumedMaterials.length === 0) return 'No materials added';
    return `${consumedMaterials.length} material${consumedMaterials.length !== 1 ? 's' : ''} added`;
  }, [consumedMaterials]);

  // ========== MEMOIZED FUNCTIONS ==========
  const formatLabourItem = useCallback((item) => formatLabourItemHelper(item), []);
  
  const formatDateTime = useCallback((dateTimeString) => formatDateTimeHelper(dateTimeString), []);
  
  const formatDateForStorage = useCallback((date) => formatDateForStorageHelper(date), []);
  
  const formatMilestone = useCallback((milestone) => {
    if (!milestone) return '';
    return `${milestone.id}`;
  }, []);

  const isFieldValid = useCallback((fieldValue) => {
    return fieldValue && typeof fieldValue === 'string' && fieldValue.trim() !== '';
  }, []);

  const isValidProgress = useCallback(() => {
    if (!progress || progress.trim() === '') return false;
    const progressValue = parseInt(progress);
    return !isNaN(progressValue) && progressValue >= 0 && progressValue <= 100;
  }, [progress]);

  const isLabourUsageValid = useCallback(() => {
    if (labourEntries.length === 0) return false;
    return labourEntries.every(entry => 
      isFieldValid(entry.workers) && 
      isFieldValid(entry.workHours) &&
      isFieldValid(entry.dateTime)
    );
  }, [labourEntries, isFieldValid]);

  // ========== INPUT VALIDATION FUNCTIONS ==========
  const validateIntegerInput = (text) => {
  if (text === '') return true;
  if (/^\d+$/.test(text)) {
    if (text.length > 1 && text.startsWith('0')) {
      return false;
    }
    return true;
  }
  return false;
};

  const validateQuantityInput = (text) => {
  if (text === '') return true;
  if (/^\d+$/.test(text)) {
    // Don't allow leading zeros (except for single '0')
    if (text.length > 1 && text.startsWith('0')) {
      return false;
    }
    return true;
  }
  return false;
};
  const validateWorkHoursInput = (text) => {
  if (text === '') return true;
  
  // Allow integers and decimals with up to 2 decimal places
  if (/^\d*\.?\d*$/.test(text)) {
    // Check for leading zeros
    if (text.includes('.')) {
      const [integerPart, decimalPart] = text.split('.');
      // Don't allow leading zero for integer part unless it's "0."
      if (integerPart.length > 1 && integerPart.startsWith('0') && integerPart !== '0') {
        return false;
      }
      // Limit decimal places to 2
      if (decimalPart && decimalPart.length > 2) {
        return false;
      }
      // Don't allow empty decimal part (e.g., "5." should be allowed)
      if (decimalPart === '') {
        return true; // Allow "5." as user might be typing
      }
    } else if (text.length > 1 && text.startsWith('0')) {
      return false;
    }
    return true;
  }
  return false;
};

 // ========== INPUT HANDLERS WITH EMOJI REMOVAL ==========
const handleWorkCompletedChange = useCallback((text) => {
  const cleanedText = removeEmojis(text);
  setWorkCompleted(cleanedText);
}, []);

const handleEquipmentUsedChange = useCallback((text) => {
  const cleanedText = removeEmojis(text);
  setEquipmentUsed(cleanedText);
}, []);

const handleWeatherConditionsChange = useCallback((text) => {
  const cleanedText = removeEmojis(text);
  setWeatherConditions(cleanedText);
}, []);

const handleSafetyReportChange = useCallback((text) => {
  const cleanedText = removeEmojis(text);
  setSafetyReport(cleanedText);
}, []);

const handleMaterialNotesChange = useCallback((text) => {
  const cleanedText = removeEmojis(text);
  setMaterialNotes(cleanedText);
}, []);

const handleIssueChange = useCallback((index, value) => {
  const cleanedText = removeEmojis(value);
  const newIssues = [...siteIssues];
  newIssues[index] = cleanedText;
  setSiteIssues(newIssues);
}, [siteIssues]);

// Add this function in the INPUT HANDLERS section:
const handleBlurCleanup = useCallback((fieldSetter) => {
  return (text) => {
    const cleanedText = removeEmojis(text);
    fieldSetter(cleanedText);
  };
}, []);

// Add handler for progress field (just in case)
const handleProgressChange = useCallback((text) => {
  // Remove all non-numeric characters except digits 0-9
  const cleanedText = text.replace(/[^0-9]/g, '');
  
  // Ensure the value doesn't exceed 100
  if (cleanedText === '') {
    setProgress('');
  } else {
    const numericValue = parseInt(cleanedText, 10);
    if (numericValue > 100) {
      setProgress('100');
    } else {
      setProgress(cleanedText);
    }
  }
}, []);
  // ========== EVENT HANDLERS ==========
  const handleLabourEntryChange = useCallback((id, field, value) => {
  // Apply validation based on field type
  let validatedValue = value;
  
  if (field === 'workers') {
    if (value === '' || validateIntegerInput(value)) {
      setLabourEntries(prev => prev.map(entry => 
        entry.id === id ? { ...entry, [field]: value } : entry
      ));
    }
  } else if (field === 'workHours') {
    // Use validateWorkHoursInput instead of validateIntegerInput for work hours
    if (value === '' || validateWorkHoursInput(value)) {
      setLabourEntries(prev => prev.map(entry => 
        entry.id === id ? { ...entry, [field]: value } : entry
      ));
    }
  } else {
    setLabourEntries(prev => prev.map(entry => 
      entry.id === id ? { ...entry, [field]: value } : entry
    ));
  }
}, []);

  const handleSelectMilestone = useCallback((milestone) => {
    console.log('Selected milestone:', milestone);
    setSelectedMilestone(milestone);
    setShowMilestoneDropdown(false);
  }, []);

  const handleRemoveIssue = useCallback((index) => {
    if (siteIssues.length > 1) {
      const newIssues = [...siteIssues];
      newIssues.splice(index, 1);
      setSiteIssues(newIssues);
    }
  }, [siteIssues]);

const handleMaterialItemSelect = useCallback((item) => {
  setSelectedMaterialItem(item);
  
  // Scroll to show quantity field (adjust the offset as needed)
  setTimeout(() => {
    materialListRef.current?.scrollToOffset({ offset: 1000, animated: true });
    // Auto-focus quantity input after selecting material
    materialQuantityRef.current?.focus();
  }, 100);
}, []);

 const handleMaterialQuantityChange = useCallback((type) => {
  let currentQty = parseInt(materialQuantity) || 1; // Use parseInt instead of parseFloat
  if (type === 'increment') {
    const newQty = currentQty + 1;
    setMaterialQuantity(newQty.toString());
  } else if (type === 'decrement' && currentQty > 1) {
    const newQty = currentQty - 1;
    setMaterialQuantity(newQty.toString());
  }
}, [materialQuantity]);

  const handleAddToConsumption = useCallback(() => {
    if (!selectedMaterialItem) {
      Alert.alert('Error', 'Please select a material item');
      return;
    }

    if (!materialQuantity || parseFloat(materialQuantity) <= 0) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    const newConsumedMaterial = {
      id: Date.now().toString(),
      item_id: selectedMaterialItem.item_id,
      item_name: selectedMaterialItem.item_name,
      category: selectedMaterialItem.category,
      unit: selectedMaterialItem.unit,
      quantity: parseFloat(materialQuantity),
      notes: materialNotes.trim(),
    };

    setConsumedMaterials(prev => [...prev, newConsumedMaterial]);
    setSelectedMaterialItem(null);
    setMaterialQuantity('1');
    setMaterialNotes('');
    setMaterialSearchQuery('');
    setShowMaterialModal(false);

    Alert.alert('Success', 'Material added to consumption list');
  }, [selectedMaterialItem, materialQuantity, materialNotes]);

  const handleRemoveConsumedMaterial = useCallback((id) => {
    setConsumedMaterials(prev => prev.filter(item => item.id !== id));
  }, []);

  const handleRemovePhoto = useCallback(() => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove this photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: () => setPhoto(null) 
        }
      ]
    );
  }, []);

  const handleDateTimePicker = useCallback((id) => {
    setCurrentPickerId(id);
    
    if (Platform.OS === 'ios') {
      const existingDateTime = labourEntries.find(entry => entry.id === id)?.dateTime;
      if (existingDateTime) {
        const [datePart, timePart] = existingDateTime.split(' ');
        const [year, month, day] = datePart.split('-').map(Number);
        const [hours, minutes] = timePart.split(':').map(Number);
        setCurrentPickerDate(new Date(year, month - 1, day, hours, minutes));
      } else {
        setCurrentPickerDate(new Date());
      }
      setShowModalDateTimePicker(true);
    } else {
      const existingDateTime = labourEntries.find(entry => entry.id === id)?.dateTime;
      if (existingDateTime) {
        const [datePart, timePart] = existingDateTime.split(' ');
        const [year, month, day] = datePart.split('-').map(Number);
        const [hours, minutes] = timePart.split(':').map(Number);
        setCurrentPickerDate(new Date(year, month - 1, day, hours, minutes));
      } else {
        setCurrentPickerDate(new Date());
      }
      setPickerMode('date');
      setShowDatePicker(true);
    }
  }, [labourEntries]);

  const handleDateChange = useCallback((event, selectedDate) => {
    if (event.type === 'dismissed') {
      if (pickerMode === 'date') {
        setShowDatePicker(false);
      } else if (pickerMode === 'time') {
        setShowTimePicker(false);
      }
      return;
    }

    if (selectedDate) {
      if (pickerMode === 'date') {
        setCurrentPickerDate(selectedDate);
        setShowDatePicker(false);
        setPickerMode('time');
        setShowTimePicker(true);
      } else if (pickerMode === 'time') {
        const combinedDate = new Date(currentPickerDate);
        combinedDate.setHours(selectedDate.getHours());
        combinedDate.setMinutes(selectedDate.getMinutes());
        
        const formattedDateTime = formatDateForStorage(combinedDate);
        handleLabourEntryChange(currentPickerId, 'dateTime', formattedDateTime);
        
        setShowTimePicker(false);
        setPickerMode('date');
      }
    }
  }, [currentPickerId, pickerMode, currentPickerDate, handleLabourEntryChange, formatDateForStorage]);

  const handleModalDateTimeConfirm = useCallback((date) => {
    setShowModalDateTimePicker(false);
    if (date) {
      const formattedDateTime = formatDateForStorage(date);
      handleLabourEntryChange(currentPickerId, 'dateTime', formattedDateTime);
    }
  }, [currentPickerId, handleLabourEntryChange, formatDateForStorage]);

  const handleModalDateTimeCancel = useCallback(() => {
    setShowModalDateTimePicker(false);
  }, []);

  // ========== PERMISSION FUNCTIONS ==========
  const requestLocationPermission = useCallback(async () => {
    console.log("Requesting location permission...");
    
    if (Platform.OS === 'ios') {
      try {
        const authStatus = await Geolocation.requestAuthorization('whenInUse');
        console.log("iOS auth status:", authStatus);
        return authStatus === 'granted';
      } catch (error) {
        console.error("iOS location permission error:", error);
        return false;
      }
    }

    try {
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      
      if (hasPermission) return true;
      
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'This app needs access to your location to capture site coordinates.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      
      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        return true;
      } else if (granted === PermissionsAndroid.RESULTS.DENIED) {
        Alert.alert(
          'Permission Denied',
          'You denied location permission. You can enable it in app settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Settings', 
              onPress: () => Linking.openSettings() 
            }
          ]
        );
      } else if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        Alert.alert(
          'Permission Blocked',
          'Location permission is permanently denied. Please enable it in app settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Settings', 
              onPress: () => Linking.openSettings() 
            }
          ]
        );
      }
      
      return false;
    } catch (err) {
      console.warn("Permission request error:", err);
      return false;
    }
  }, []);

  const requestCameraPermission = useCallback(async () => {
    if (Platform.OS === 'android') {
      try {
        const cameraGranted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'This app needs access to your camera to take photos.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        
        const storageGranted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: 'Storage Permission',
            message: 'This app needs access to your storage to save photos.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        
        return cameraGranted === PermissionsAndroid.RESULTS.GRANTED && 
               storageGranted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  }, []);

  const requestGalleryPermission = useCallback(async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          {
            title: 'Gallery Permission',
            message: 'This app needs access to your gallery to select photos.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  }, []);

  const handleCaptureLocation = useCallback(async () => {
    console.log("Starting location capture...");
    
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      setLocation(prev => ({
        ...prev,
        error: 'Location permission denied',
        loading: false,
        permission: 'denied'
      }));
      
      Alert.alert(
        'Permission Required',
        'Location permission is required to capture site coordinates.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open Settings', 
            onPress: () => Linking.openSettings() 
          }
        ]
      );
      return;
    }

    setLocation(prev => ({ ...prev, loading: true, error: '' }));

    const options = {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 10000
    };

    Geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        let address = 'Coordinates captured';
        
        try {
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Geocoding timeout')), 5000)
          );
          
          const geocodingPromise = fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          ).then(response => response.ok ? response.json() : null);
          
          try {
            const data = await Promise.race([geocodingPromise, timeoutPromise]);
            if (data && data.display_name) {
              address = data.display_name;
            }
          } catch (geocodeError) {
            console.log("Geocoding failed:", geocodeError);
          }
          
          setLocation({
            latitude: latitude,
            longitude: longitude,
            accuracy: accuracy,
            timestamp: new Date().toISOString(),
            error: '',
            loading: false,
            permission: 'granted',
            address: address
          });
          
          Alert.alert(
            'Location Captured',
            `Coordinates captured successfully!\n\nLatitude: ${latitude.toFixed(6)}\nLongitude: ${longitude.toFixed(6)}`,
            [{ text: 'OK' }]
          );
        } catch (error) {
          setLocation({
            latitude: latitude,
            longitude: longitude,
            accuracy: accuracy,
            timestamp: new Date().toISOString(),
            error: '',
            loading: false,
            permission: 'granted',
            address: `Coordinates: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
          });
        }
      },
      (error) => {
        let errorMessage = 'Location capture failed';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. Please enable location services.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable. Please check your device location settings.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out. Please try again.';
            break;
          default:
            errorMessage = error.message || 'Location capture failed';
        }
        
        setLocation(prev => ({
          ...prev,
          error: errorMessage,
          loading: false,
          permission: error.code === error.PERMISSION_DENIED ? 'denied' : 'prompt'
        }));
        
        Alert.alert('Location Error', errorMessage, [
          { text: 'OK' },
          ...(error.code === error.PERMISSION_DENIED ? [{
            text: 'Settings',
            onPress: () => Linking.openSettings()
          }] : [])
        ]);
      },
      options
    );
  }, [requestLocationPermission]);

  const handleTakePhoto = useCallback(async () => {
    console.log("Taking photo with camera...");
    
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Camera permission is required to take photos.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open Settings', 
            onPress: () => Linking.openSettings() 
          }
        ]
      );
      return;
    }
    
    const options = {
      mediaType: 'photo',
      cameraType: 'back',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
    };
    
    launchCamera(options, (response) => {
      if (response.didCancel) {
        console.log('User cancelled camera');
      } else if (response.error) {
        Alert.alert('Error', `Failed to take photo: ${response.error}`);
      } else if (response.assets && response.assets[0]) {
        const photoAsset = response.assets[0];
        const capturedPhoto = {
          uri: photoAsset.uri,
          type: photoAsset.type || 'image/jpeg',
          name: photoAsset.fileName || `site_photo_${Date.now()}.jpg`,
          width: photoAsset.width || 0,
          height: photoAsset.height || 0,
          fileSize: photoAsset.fileSize || 0,
          timestamp: new Date().toISOString(),
          location: location.latitude ? location : null,
        };
        
        setPhoto(capturedPhoto);
        Alert.alert('Success', 'Site photo has been captured successfully!');
      }
    });
  }, [requestCameraPermission, location]);

  const handleChooseFromGallery = useCallback(async () => {
    console.log("Choosing photo from gallery...");
    
    const hasPermission = await requestGalleryPermission();
    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Storage permission is required to access photos.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open Settings', 
            onPress: () => Linking.openSettings() 
          }
        ]
      );
      return;
    }
    
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      selectionLimit: 1,
      includeBase64: false,
    };
    
    launchImageLibrary(options, (response) => {
      if (response.didCancel) {
        console.log('User cancelled gallery');
      } else if (response.error) {
        Alert.alert('Error', `Failed to select photo: ${response.error}`);
      } else if (response.assets && response.assets[0]) {
        const photoAsset = response.assets[0];
        const selectedPhoto = {
          uri: photoAsset.uri,
          type: photoAsset.type || 'image/jpeg',
          name: photoAsset.fileName || `site_photo_${Date.now()}.jpg`,
          width: photoAsset.width || 0,
          height: photoAsset.height || 0,
          fileSize: photoAsset.fileSize || 0,
          timestamp: new Date().toISOString(),
          location: location.latitude ? location : null,
        };
        
        setPhoto(selectedPhoto);
        Alert.alert('Success', 'Site photo has been selected from gallery!');
      }
    });
  }, [requestGalleryPermission, location]);

  const handleCapturePhoto = useCallback(() => {
    Alert.alert(
      'Site Photo',
      'How would you like to add a photo?',
      [
        { 
          text: 'Take Photo', 
          onPress: () => handleTakePhoto() 
        },
        { 
          text: 'Choose from Gallery', 
          onPress: () => handleChooseFromGallery() 
        },
        { 
          text: 'Cancel', 
          style: 'cancel' 
        }
      ]
    );
  }, [handleTakePhoto, handleChooseFromGallery]);

  // ========== DATA FETCHING ==========
  const fetchProjects = useCallback(async () => {
    try {
      setIsLoadingProjects(true);
      const data = await getProjects();
      setProjects(data);
    } catch (error) {
      console.log("Error loading projects:", error);
      Alert.alert("Error", "Failed to load projects. Please try again.");
    } finally {
      setIsLoadingProjects(false);
    }
  }, []);

  const loadInventoryItems = useCallback(async () => {
    try {
      const data = await getInventoryItems();
      setInventoryItems(data);
      setFilteredInventoryItems(data);
    } catch (error) {
      console.error("Error loading inventory items:", error);
    }
  }, []);

  // ========== USE EFFECTS ==========
  useEffect(() => {
    let mounted = true;
    const loadLabourResources = async () => {
      try {
        setIsLoadingLabour(true);
        const data = await getLabourResources();
        if (mounted) setLabourList(data);
      } catch (err) {
        console.log("Error loading labour resources:", err);
      } finally {
        setIsLoadingLabour(false);
      }
    };
    loadLabourResources();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadInitialData = async () => {
      try {
        const user = await getUser();
        if (mounted && user) setSupervisorId(user.user_id);
        
        await fetchProjects();
        
        const today = new Date();
        const formattedDate = today.toISOString().split('T')[0];
        if (mounted) setRequestDate(formattedDate);
      } catch (error) {
        console.log("Error loading initial data:", error);
      }
    };
    loadInitialData();
    return () => { mounted = false; };
  }, [fetchProjects]);

  useEffect(() => {
    let mounted = true;
    const fetchProjectMilestones = async () => {
      if (selectedProject?.id) {
        try {
          setIsLoadingMilestones(true);
          const milestoneData = await getMilestones(selectedProject.project);
          if (mounted) setMilestones(milestoneData);
        } catch (error) {
          console.log("Error loading milestones:", error);
          Alert.alert("Error", "Failed to load project milestones.");
        } finally {
          setIsLoadingMilestones(false);
        }
      }
    };
    fetchProjectMilestones();
    return () => { mounted = false; };
  }, [selectedProject]);

  useEffect(() => {
    if (showMaterialModal) {
      loadInventoryItems();
    }
  }, [showMaterialModal, loadInventoryItems]);

  useEffect(() => {
    if (materialSearchQuery.trim() === '') {
      setFilteredInventoryItems(inventoryItems);
    } else {
      const filtered = inventoryItems.filter((item) =>
        item.item_id.toLowerCase().includes(materialSearchQuery.toLowerCase()) ||
        item.item_name.toLowerCase().includes(materialSearchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(materialSearchQuery.toLowerCase())
      );
      setFilteredInventoryItems(filtered);
    }
  }, [materialSearchQuery, inventoryItems]);

  useEffect(() => {
    if (!autoRequestedGeo) {
      setAutoRequestedGeo(true);
    }
  }, [autoRequestedGeo]);

  // ========== FORM NAVIGATION ==========
  const goToNextSection = useCallback(() => {
    const sections = Object.values(FORM_SECTIONS);
    const currentIndex = sections.indexOf(activeSection);
    if (currentIndex < sections.length - 1) {
      setActiveSection(sections[currentIndex + 1]);
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);
    }
  }, [activeSection]);

  const goToPreviousSection = useCallback(() => {
    const sections = Object.values(FORM_SECTIONS);
    const currentIndex = sections.indexOf(activeSection);
    if (currentIndex > 0) {
      setActiveSection(sections[currentIndex - 1]);
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);
    }
  }, [activeSection]);

  const validateCurrentSection = useCallback(() => {
    switch (activeSection) {
      case FORM_SECTIONS.PROJECT_SELECTION:
        return selectedProject ? '' : 'Please select a project';
      
      case FORM_SECTIONS.DETAILS:
        if (!supervisorId || supervisorId.trim() === '') return 'Please enter Supervisor ID';
        if (!status || status.trim() === '') return 'Please select project status';
        if (!workCompleted || workCompleted.trim() === '') return 'Please describe work completed';
        return '';
      
      case FORM_SECTIONS.LABOUR_USAGE:
        if (labourEntries.length === 0) return 'Please add at least one labour entry';

        // Check if there are any entries still in editing mode
      const editingEntries = labourEntries.filter(entry => entry.isEditing);
      if (editingEntries.length > 0) {
        return 'Please save all labour entries before proceeding';
      }
        
        const invalidEntries = labourEntries.filter(entry => 
          !entry.workers || entry.workers.trim() === '' || 
          !entry.workHours || entry.workHours.trim() === '' ||
          !entry.dateTime || entry.dateTime.trim() === ''
        );
        
        if (invalidEntries.length > 0) return 'Please fill all fields for each labour entry';
        return '';
      
      case FORM_SECTIONS.EQUIPMENT_WEATHER:
        if (!equipmentUsed || equipmentUsed.trim() === '') return 'Please enter equipment used';
        if (!weatherConditions || weatherConditions.trim() === '') return 'Please enter weather conditions';
        if (!selectedMilestone) return 'Please select a milestone';
        if (!progress || progress.trim() === '') return 'Please enter progress percentage';
        if (!isValidProgress()) return 'Progress must be a number between 0 and 100';
        return '';
      
      case FORM_SECTIONS.COMPLIANCE:
        if (!safetyReport || safetyReport.trim() === '') return 'Please enter safety compliance report';
        if (consumedMaterials.length === 0) return 'No materials added. Are you sure?';
        return '';
      
      case FORM_SECTIONS.LOCATION:
        return location.latitude ? '' : 'Please capture location';
      
      case FORM_SECTIONS.PHOTO:
        return photo ? '' : 'Please capture site photo';
      
      default:
        return '';
    }
  }, [
    activeSection, selectedProject, supervisorId, status, workCompleted,
    labourEntries, equipmentUsed, weatherConditions, selectedMilestone, progress, 
    isValidProgress, safetyReport, consumedMaterials, location, photo
  ]);

  const handleNext = useCallback(() => {
    setTimeout(() => {
      const error = validateCurrentSection();
      if (error) {
        Alert.alert('Validation Error', error);
        return;
      }
      goToNextSection();
    }, 50);
  }, [validateCurrentSection, goToNextSection]);

  // ========== FORM SUBMISSION ==========
  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    
    const statusMapping = {
      'on track': 'on track',
      'delayed': 'delayed',
      'halted': 'halted'
    };

    // Final validation
    const finalValidationErrors = [];
    
    if (!selectedProject) finalValidationErrors.push('Please select a project');
    if (!isFieldValid(supervisorId)) finalValidationErrors.push('Please enter Supervisor ID');
    if (!status) finalValidationErrors.push('Please select project status');
    if (!isFieldValid(workCompleted)) finalValidationErrors.push('Please describe work completed');
    if (!isFieldValid(equipmentUsed)) finalValidationErrors.push('Please enter equipment used');
    if (!isFieldValid(weatherConditions)) finalValidationErrors.push('Please enter weather conditions');
    if (!selectedMilestone) finalValidationErrors.push('Please select a milestone');
    if (!isFieldValid(progress)) finalValidationErrors.push('Please enter progress percentage');
    if (!isValidProgress()) finalValidationErrors.push('Progress must be a number between 0 and 100');
    if (!isFieldValid(safetyReport)) finalValidationErrors.push('Please enter safety compliance report');
    if (consumedMaterials.length === 0) finalValidationErrors.push('Please add material consumption');
    if (!location.latitude) finalValidationErrors.push('Please capture location');
    if (!photo) finalValidationErrors.push('Please capture site photo');
    
    if (finalValidationErrors.length > 0) {
      Alert.alert('Validation Error', finalValidationErrors[0]);
      return;
    }

    if (!isLabourUsageValid()) {
      Alert.alert('Validation Error', 'Please fill all labour usage fields');
      return;
    }

    try {
      setIsSubmitting(true);

      const materialsJson = consumedMaterials.map(material => ({
        item: material.item_id,
        item_name: material.item_name,
        quantity_used: material.quantity,
        notes: material.notes || ''
      }));

      const labourUsageJson = savedLabourEntries.map(entry => {
        let dateIso;
        try {
          if (entry.dateTime.includes(' ')) {
            const [datePart, timePart] = entry.dateTime.split(' ');
            dateIso = `${datePart}T${timePart}:00Z`;
          } else {
            const date = new Date(entry.dateTime);
            dateIso = date.toISOString();
          }
        } catch (e) {
          console.error('Error parsing date:', e);
          dateIso = new Date().toISOString();
        }

        return {
          labour_resource: entry.labourData?.id,
          number_of_workers: parseInt(entry.workers, 10) || 0,
          work_hours: parseFloat(entry.workHours) || 0,
          date: dateIso
        };
      });

      const formData = new FormData();
      
      // Add text fields
      formData.append('project', selectedProject.project);
      formData.append('site_supervisor_id', supervisorId.trim());
      formData.append('work_completed', workCompleted.trim());
      formData.append('equipment_used', equipmentUsed.trim());
      formData.append('weather_conditions', weatherConditions.trim());
      formData.append('safety_compliance_report', safetyReport.trim());
      formData.append('site_issues', siteIssues.filter(issue => issue && issue.trim()).join('; ') || '');
      
      const backendStatus = statusMapping[status] || status;
      formData.append('site_execution_status', backendStatus);
      
      formData.append('progress_percent', progress);
      formData.append('milestone', selectedMilestone.id.toString());
      formData.append('material_consumption', JSON.stringify(materialsJson));
      formData.append('labour_usage_input', JSON.stringify(labourUsageJson));
      
      if (location.latitude && location.longitude) {
        formData.append('latitude', location.latitude.toString());
        formData.append('longitude', location.longitude.toString());
        if (location.accuracy) {
          formData.append('location_accuracy', location.accuracy.toString());
        }
        formData.append('location_timestamp', location.timestamp || new Date().toISOString());
      }
      
      if (photo) {
        const photoFile = {
          uri: photo.uri,
          type: photo.type || 'image/jpeg',
          name: photo.name || `site_photo_${Date.now()}.jpg`,
        };
        formData.append('photo_evidence', photoFile);
      }
      
      formData.append('device_id', 'React Native App');
      
      const response = await createSiteExecution(formData);
      
      console.log('✅ API Response:', response);
      
      setIsSubmitting(false);
      
      Alert.alert(
        'Success',
        `Site report submitted successfully!\nSite ID: ${response.site_id || response.daily_progress_report_id || 'N/A'}`,
        [
          { 
            text: 'OK', 
            onPress: () => navigation.goBack() 
          }
        ]
      );
      
    } catch (error) {
      setIsSubmitting(false);
      
      console.error('❌ API Error:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      
      let errorMessage = 'Failed to submit site report. Please try again.';
      if (error.response?.data) {
        const data = error.response.data;
        if (typeof data === 'string') {
          errorMessage = data;
        } else if (typeof data === 'object') {
          const errors = [];
          Object.keys(data).forEach(key => {
            if (Array.isArray(data[key])) {
              errors.push(...data[key]);
            } else if (typeof data[key] === 'string') {
              errors.push(`${key}: ${data[key]}`);
            } else {
              errors.push(JSON.stringify(data[key]));
            }
          });
          errorMessage = errors.join('\n');
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Submission Failed', errorMessage);
    }
  }, [
    selectedProject, supervisorId, status, workCompleted, isFieldValid,
    equipmentUsed, weatherConditions, selectedMilestone, progress, isValidProgress,
    safetyReport, consumedMaterials, location, photo, isLabourUsageValid,
    savedLabourEntries, siteIssues, navigation, isSubmitting
  ]);

  // ========== RENDER FUNCTIONS ==========

  // Render project selection section with loading state
  const renderProjectSection = () => (
    <View style={[siteReportStyles.section, { padding: 16 }]}>
      <Text style={siteReportStyles.sectionTitle}>
        Select Project <Text style={siteReportStyles.requiredStar}>*</Text>
      </Text>

      {isLoadingProjects ? (
        <View style={siteReportStyles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={siteReportStyles.loadingText}>
            Loading projects...
          </Text>
        </View>
      ) : (
        <View style={siteReportStyles.projectListContainer}>
          {projects.length === 0 ? (
            <View style={siteReportStyles.emptyStateContainer}>
              <Icon name="folder-off" size={48} color="#9CA3AF" />
              <Text style={siteReportStyles.emptyStateText}>
                No projects available
              </Text>
            </View>
          ) : (
            projects.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  siteReportStyles.projectItem,
                  selectedProject?.id === item.id &&
                  siteReportStyles.projectItemSelected
                ]}
                onPress={() => setSelectedProject(item)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={siteReportStyles.projectId}>{item.project}</Text>
                  <Text style={siteReportStyles.projectName}>{item.project_name}</Text>
                </View>

                {selectedProject?.id === item.id && (
                  <Icon name="check-circle" size={20} color="#10B981" />
                )}
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
    </View>
  );

  // Render details section
  const renderDetailsSection = () => (
    <View style={{ padding: 16 }}>
      <View style={siteReportStyles.formContainer}>
        <View style={siteReportStyles.formGroup}>
          <Text style={siteReportStyles.label}>Project</Text>
          <Text style={[siteReportStyles.input, { color: '#6B7280' }]}>
            {selectedProject?.project} - {selectedProject?.project_name}
          </Text>
        </View>

        <View style={siteReportStyles.section}>
          <View style={siteReportStyles.sectionHeader}>
            <View style={siteReportStyles.sectionIcon}>
              <Icon name="description" size={18} color="#FFFFFF" />
            </View>
            <Text style={siteReportStyles.sectionTitle}>Details</Text>
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Status <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            
            <View style={siteReportStyles.statusButtonsContainer}>
              <TouchableOpacity
                style={[
                  siteReportStyles.statusButton,
                  status === 'on track' && siteReportStyles.statusButtonSelected
                ]}
                onPress={() => setStatus('on track')}
              >
                <Icon 
                  name="check-circle" 
                  size={16} 
                  color={status === 'on track' ? '#FFFFFF' : '#10B981'} 
                />
                <Text style={[
                  siteReportStyles.statusButtonText,
                  status === 'on track' && siteReportStyles.statusButtonTextSelected
                ]}>
                  On Track
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  siteReportStyles.statusButton,
                  status === 'delayed' && siteReportStyles.statusButtonSelected
                ]}
                onPress={() => setStatus('delayed')}
              >
                <Icon 
                  name="warning" 
                  size={16} 
                  color={status === 'delayed' ? '#FFFFFF' : '#F59E0B'} 
                />
                <Text style={[
                  siteReportStyles.statusButtonText,
                  status === 'delayed' && siteReportStyles.statusButtonTextSelected
                ]}>
                  Delayed
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  siteReportStyles.statusButton,
                  status === 'halted' && siteReportStyles.statusButtonSelected
                ]}
                onPress={() => setStatus('halted')}
              >
                <Icon 
                  name="error" 
                  size={16} 
                  color={status === 'halted' ? '#FFFFFF' : '#EF4444'} 
                />
                <Text style={[
                  siteReportStyles.statusButtonText,
                  status === 'halted' && siteReportStyles.statusButtonTextSelected
                ]}>
                  Halted
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Site Supervisor ID <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            <TextInput
              style={[
                siteReportStyles.input,
                { backgroundColor: "#F3F4F6", color: "#6B7280" }
              ]}
              value={supervisorId}
              editable={false}
              selectTextOnFocus={false}
            />
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Work Completed <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            <TextInput
              style={[
                siteReportStyles.input,
                siteReportStyles.textArea,
              ]}
              placeholder="Describe the work completed today..."
              value={workCompleted}
              onChangeText={handleWorkCompletedChange}
              multiline={true}
              numberOfLines={4}
              textAlignVertical="top"
              returnKeyType="done"
            />
          </View>
        </View>
      </View>
    </View>
  );

  // Render labour usage section
  const renderLabourUsageSection = () => {
    const formatLabourItem = (item) => {
      const category = item.category?.category || 'Unknown';
      const subcategory = item.category?.subcategory || 'Unknown';
      const vendor = item.vendor || (item.is_company ? 'Company' : 'No Vendor');
      
      return `${category} - ${subcategory} (${vendor})`;
    };

    const getUniqueLabourOptions = () => {
      if (!labourList || labourList.length === 0) return [];
      
      const seen = new Set();
      return labourList.filter(item => {
        const key = `${item.category?.category}-${item.category?.subcategory}-${item.vendor_name || (item.is_company ? 'company' : 'no-vendor')}`;
        if (seen.has(key)) {
          return false;
        }
        seen.add(key);
        return true;
      });
    };

    const uniqueLabourOptions = getUniqueLabourOptions();
    
    return (
      <View style={{ padding: 16 }}>
        <View style={siteReportStyles.formContainer}>
          <View style={siteReportStyles.section}>
            <View style={siteReportStyles.sectionHeader}>
              <View style={[siteReportStyles.sectionIcon, { backgroundColor: '#10B981' }]}>
                <Icon name="engineering" size={18} color="#FFFFFF" />
              </View>
              <Text style={siteReportStyles.sectionTitle}>Labour Usage</Text>
            </View>

            {isLoadingLabour ? (
              <View style={siteReportStyles.loadingContainer}>
                <ActivityIndicator size="large" color="#10B981" />
                <Text style={siteReportStyles.loadingText}>
                  Loading labour resources...
                </Text>
              </View>
            ) : (
              <>
                {/* Section 1: Add New Labour Form */}
                <View style={siteReportStyles.formGroup}>
                  <Text style={siteReportStyles.label}>
                    Add Labour <Text style={siteReportStyles.requiredStar}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={[
                      siteReportStyles.selectContainer,
                      { marginBottom: 0 }
                    ]}
                    onPress={() => {
                      setShowLabourDropdown(!showLabourDropdown);
                      Keyboard.dismiss();
                    }}
                  >
                    <Text style={[
                      siteReportStyles.selectText,
                      labourEntries.length === 0 && siteReportStyles.placeholderText
                    ]}>
                      {labourEntries.length > 0 
                        ? `Add More Labour (${labourEntries.length} added)`
                        : 'Select Labour Type'}
                    </Text>
                    <Icon 
                      name={showLabourDropdown ? "arrow-drop-up" : "arrow-drop-down"} 
                      size={24} 
                      color="#6B7280" 
                    />
                  </TouchableOpacity>

                  {/* Labour Options Dropdown */}
                  {showLabourDropdown && (
                    <View style={[siteReportStyles.dropdownContainer, { maxHeight: 200 }]}>
                      <ScrollView 
                        nestedScrollEnabled={true}
                        showsVerticalScrollIndicator={true}
                        style={{ maxHeight: 200 }}
                      >
                        {uniqueLabourOptions.length > 0 ? (
                          uniqueLabourOptions.map((item, index) => {
                            const isAdded = labourEntries.some(entry => 
                              entry.labourType === formatLabourItem(item)
                            );
                            
                            return (
                              <TouchableOpacity
                                key={`${item.id}-${index}`}
                                style={[
                                  siteReportStyles.dropdownItem,
                                  isAdded && { backgroundColor: '#F3F4F6' }
                                ]}
                                onPress={() => {
                                  if (!isAdded) {
                                    const newId = labourEntries.length > 0 
                                      ? Math.max(...labourEntries.map(l => l.id)) + 1 
                                      : 1;
                                    
                                    const newEntry = {
                                      id: newId,
                                      labourType: formatLabourItem(item),
                                      labourData: item,
                                      workers: '',
                                      workHours: '',
                                      dateTime: '',
                                      isEditing: true
                                    };
                                    
                                    setLabourEntries([newEntry, ...labourEntries]);
                                    setSelectedLabourTypes(prev => [...prev, formatLabourItem(item)]);
                                  }
                                  setShowLabourDropdown(false);
                                }}
                                disabled={isAdded}
                              >
                                <Text style={[
                                  siteReportStyles.dropdownItemText,
                                  isAdded && { color: '#9CA3AF' }
                                ]}>
                                  {formatLabourItem(item)}
                                </Text>
                                {isAdded && (
                                  <Icon name="check" size={16} color="#10B981" style={{ marginLeft: 8 }} />
                                )}
                              </TouchableOpacity>
                            );
                          })
                        ) : (
                          <View style={{ padding: 12 }}>
                            <Text style={{ color: '#6B7280', textAlign: 'center' }}>
                              No labour resources available
                            </Text>
                          </View>
                        )}
                      </ScrollView>
                    </View>
                  )}
                </View>

                {/* Section 2: Active/Editing Entry Form */}
                {labourEntries.filter(entry => entry.isEditing).map((entry) => (
                  <View key={entry.id} style={[
                    siteReportStyles.labourCard,
                    { 
                      backgroundColor: '#F9FAFB',
                      borderWidth: 2,
                      borderColor: '#f6f9feff',
                      borderRadius: 8,
                      marginBottom: 16,
                    }
                  ]}>
                    {/* Editing Header */}
                    <View style={[
                      siteReportStyles.labourHeader,
                      { 
                        paddingHorizontal: 0,
                        paddingVertical: 10,
                        backgroundColor: 'transparent',
                        borderBottomWidth: 0.5,
                        borderBottomColor: '#dddde4ff',
                        borderTopLeftRadius: 6,
                        borderTopRightRadius: 6,
                      }
                    ]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={[
                          siteReportStyles.labourTypeText,
                          { fontSize: 15, fontWeight: '600', color: '#171718ff' }
                        ]}>
                          {entry.labourType}
                        </Text>
                      </View>
                      <TouchableOpacity 
                        onPress={() => {
                          if (entry.workers && entry.workHours && entry.dateTime) {
                            setLabourEntries(prev => {
                              const updated = prev.map(e =>
                                e.id === entry.id ? { ...e, isEditing: false } : e
                              );
                              return updated;
                            });
                          } else {
                            setLabourEntries(prev => prev.filter(e => e.id !== entry.id));
                          }
                        }}
                        style={{
                          padding: 4,
                          borderRadius: 4,
                          backgroundColor: entry.workers && entry.workHours && entry.dateTime ? '#DCFCE7' : 'transparent',
                        }}
                      >
                        <Icon 
                          name={entry.workers && entry.workHours && entry.dateTime ? "check" : "close"} 
                          size={20} 
                          color={entry.workers && entry.workHours && entry.dateTime ? '#10B981' : '#171718ff'} 
                        />
                      </TouchableOpacity>
                    </View>

                    {/* Labour Fields */}
                    <View style={[
                      siteReportStyles.labourFields,
                      { padding: 12 }
                    ]}>
                      {/* Workers Field */}
                      <View style={siteReportStyles.labourField}>
                        <Text style={siteReportStyles.label}>
                          Workers <Text style={siteReportStyles.requiredStar}>*</Text>
                        </Text>
                        <TextInput
                          style={[siteReportStyles.input, siteReportStyles.numericInput]}
                          placeholder="Number of workers"
                          value={entry.workers}
                          onChangeText={(value) => handleLabourEntryChange(entry.id, 'workers', value)}
                          keyboardType="number-pad"
                          returnKeyType="next"
                          maxLength={3}
                        />
                      </View>

                      {/* Work Hours Field */}
                      <View style={siteReportStyles.labourField}>
                        <Text style={siteReportStyles.label}>
                          Work Hours <Text style={siteReportStyles.requiredStar}>*</Text>
                        </Text>
                        <TextInput
                          style={[siteReportStyles.input, siteReportStyles.numericInput]}
                          placeholder="Hours worked"
                          value={entry.workHours}
                          onChangeText={(value) => handleLabourEntryChange(entry.id, 'workHours', value)}
                          keyboardType="decimal-pad" // Changed from "number-pad" to "decimal-pad"
                          returnKeyType="next"
                          maxLength={6} // Increased to allow decimals (e.g., 123.45)
                        />
                      </View>
                      {/* Date & Time Field */}
                      <View style={siteReportStyles.labourField}>
                        <Text style={siteReportStyles.label}>
                          Date & Time <Text style={siteReportStyles.requiredStar}>*</Text>
                        </Text>
                        <TouchableOpacity
                          style={[
                            siteReportStyles.dateTimeInput,
                            { 
                              borderWidth: 1,
                              borderColor: '#D1D5DB',
                              borderRadius: 6,
                              paddingHorizontal: 12,
                              paddingVertical: 10,
                              backgroundColor: '#FFFFFF',
                            }
                          ]}
                          onPress={() => handleDateTimePicker(entry.id)}
                        >
                          <Text style={[
                            siteReportStyles.dateTimeText,
                            !entry.dateTime && siteReportStyles.placeholderText
                          ]}>
                            {entry.dateTime ? formatDateTime(entry.dateTime) : 'Select date & time'}
                          </Text>
                          <Icon name="event" size={18} color="#6B7280" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Save Button */}
                    <View style={{
                      flexDirection: 'row',
                      padding: 12,
                    }}>
                      <TouchableOpacity
                        style={{
                          position: 'absolute',
                          right: 12,
                          backgroundColor: '#3B82F6',
                          paddingVertical: 10,
                          paddingHorizontal: 20,
                          borderRadius: 6,
                          alignItems: 'center',
                        }}
                        onPress={() => {
                          if (entry.workers && entry.workHours && entry.dateTime) {
                            setLabourEntries(prev => prev.map(e => 
                              e.id === entry.id ? { ...e, isEditing: false } : e
                            ));
                          } else {
                            Alert.alert('Incomplete', 'Please fill all fields before saving');
                          }
                        }}
                      >
                        <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>
                          Save
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                {/* Section 3: Saved Entries (Read-only) */}
                {labourEntries.filter(entry => !entry.isEditing).length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={[
                      siteReportStyles.label,
                      { marginBottom: 12, fontSize: 16, fontWeight: '600' }
                    ]}>
                      Saved Labour Entries ({labourEntries.filter(entry => !entry.isEditing).length})
                    </Text>
                    
                    {labourEntries.filter(entry => !entry.isEditing).map((entry) => (
                      <View key={entry.id} style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: '#E5E7EB',
                        marginBottom: 12,
                        overflow: 'hidden',
                      }}>
                        {/* Entry Header */}
                        <View style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          paddingHorizontal: 12,
                          paddingVertical: 10,
                          backgroundColor: '#F9FAFB',
                          borderBottomWidth: 1,
                          borderBottomColor: '#E5E7EB',
                        }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={{ fontWeight: '600', color: '#111827' }}>
                              {entry.labourType}
                            </Text>
                          </View>
                          
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <TouchableOpacity 
                              onPress={() => {
                                setLabourEntries(prev => prev.filter(e => e.id !== entry.id));
                              }}
                              style={{
                                padding: 6,
                                borderRadius: 4,
                                backgroundColor: '#FEE2E2',
                              }}
                            >
                              <Icon name="delete" size={18} color="#DC2626" />
                            </TouchableOpacity>
                          </View>
                        </View>
                        
                        {/* Entry Details */}
                        <View style={{
                          padding: 12,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                          <View>
                            <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 2 }}>
                              Workers
                            </Text>
                            <Text style={{ fontWeight: '500', color: '#111827' }}>
                              {entry.workers}
                            </Text>
                          </View>
                          
                          <View>
                          <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 2 }}>
                            Work Hours
                          </Text>
                          <Text style={{ fontWeight: '500', color: '#111827' }}>
                            {entry.workHours} {parseFloat(entry.workHours) === 1 ? 'hour' : 'hours'}
                          </Text>
                        </View>
                          
                          <View>
                            <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 2 }}>
                              Date & Time
                            </Text>
                            <Text style={{ fontWeight: '500', color: '#111827' }}>
                              {entry.dateTime ? formatDateTime(entry.dateTime) : 'Not set'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Empty State */}
                {labourEntries.length === 0 && (
                  <View style={{
                    padding: 20,
                    backgroundColor: '#F9FAFB',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    borderStyle: 'dashed',
                    alignItems: 'center',
                    marginTop: 16,
                  }}>
                    <Icon name="info" size={32} color="#9CA3AF" />
                    <Text style={{
                      marginTop: 8,
                      color: '#6B7280',
                      textAlign: 'center',
                      fontSize: 14,
                    }}>
                      No labour entries added yet. Select a labour type above to add.
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </View>
    );
  };

  // Render equipment & weather section
  const renderEquipmentWeatherSection = () => (
    <View style={{ padding: 16 }}>
      <View style={siteReportStyles.formContainer}>
        <View style={siteReportStyles.section}>
          <View style={siteReportStyles.sectionHeader}>
            <View style={[siteReportStyles.sectionIcon, { backgroundColor: '#F59E0B' }]}>
              <Icon name="build" size={18} color="#FFFFFF" />
            </View>
            <Text style={siteReportStyles.sectionTitle}>Equipment & Conditions</Text>
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Equipment Used <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            <TextInput
              style={[
                siteReportStyles.input,
                siteReportStyles.textArea,
              ]}
              placeholder="List equipment used (e.g., Excavator, Crane, Concrete Mixer...)"
              value={equipmentUsed}
              onChangeText={handleEquipmentUsedChange}
              multiline={true}
              numberOfLines={3}
              textAlignVertical="top"
              returnKeyType="next"
            />
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Weather Conditions <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            <TextInput
              style={[
                siteReportStyles.input,
              ]}
              placeholder="Describe weather conditions (e.g., Sunny, Cloudy, Rainy...)"
              value={weatherConditions}
              onChangeText={handleWeatherConditionsChange}
              returnKeyType="next"
            />
          </View>

          {/* Milestone Field */}
          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Milestone <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            {isLoadingMilestones ? (
              <View style={siteReportStyles.loadingContainer}>
                <ActivityIndicator size="small" color="#3B82F6" />
                <Text style={[siteReportStyles.loadingText, { fontSize: 12 }]}>
                  Loading milestones...
                </Text>
              </View>
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    siteReportStyles.selectContainer,
                  ]}
                  onPress={() => {
                    if (!selectedProject) {
                      Alert.alert("Select Project", "Please select a project first to view milestones.");
                      return;
                    }
                    setShowMilestoneDropdown(!showMilestoneDropdown);
                    Keyboard.dismiss();
                  }}
                >
                  <Text style={[
                    siteReportStyles.selectText,
                    !selectedMilestone && siteReportStyles.placeholderText
                  ]}>
                    {selectedMilestone ? formatMilestone(selectedMilestone) : 'Select Milestone'}
                  </Text>
                  <Icon 
                    name={showMilestoneDropdown ? "arrow-drop-up" : "arrow-drop-down"} 
                    size={24} 
                    color="#6B7280" 
                  />
                </TouchableOpacity>

                {/* Milestone Options Dropdown */}
                {showMilestoneDropdown && (
                  <View style={[siteReportStyles.dropdownContainer, { maxHeight: 200 }]}>
                    <ScrollView 
                      nestedScrollEnabled={true}
                      showsVerticalScrollIndicator={true}
                      style={{ maxHeight: 200 }}
                    >
                      {milestones.length > 0 ? (
                        milestones.map((milestone) => (
                          <TouchableOpacity
                            key={milestone.id}
                            style={[
                              siteReportStyles.dropdownItem,
                              selectedMilestone?.id === milestone.id && { backgroundColor: '#F3F4F6' }
                            ]}
                            onPress={() => handleSelectMilestone(milestone)}
                          >
                            <Text style={[
                              siteReportStyles.dropdownItemText,
                              selectedMilestone?.id === milestone.id && { color: '#1E40AF' }
                            ]}>
                              {formatMilestone(milestone)}
                            </Text>
                            {selectedMilestone?.id === milestone.id && (
                              <Icon name="check" size={16} color="#10B981" style={{ marginLeft: 8 }} />
                            )}
                          </TouchableOpacity>
                        ))
                      ) : (
                        <View style={{ padding: 12 }}>
                          <Text style={{ color: '#6B7280', textAlign: 'center' }}>
                            {selectedProject 
                              ? 'No milestones available for this project'
                              : 'Please select a project first'
                            }
                          </Text>
                        </View>
                      )}
                    </ScrollView>
                  </View>
                )}
              </>
            )}
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Progress % <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TextInput
                  style={[
                    siteReportStyles.input,
                    siteReportStyles.numericInput,
                    { flex: 1, marginRight: 12 },
                  ]}
                  placeholder="0-100"
                  value={progress}
                  onChangeText={handleProgressChange}
                  keyboardType="numeric"
                  maxLength={3} // This ensures maximum 3 digits (0-100)
                  returnKeyType="done"
                />
              <Text style={{ fontSize: 16, color: '#6B7280' }}>%</Text>
            </View>
            {progress && !isValidProgress() && (
              <Text style={{ color: '#EF4444', fontSize: 12, marginTop: 4 }}>
                Progress must be between 0 and 100
              </Text>
            )}
            {isValidProgress() && (
              <View style={[siteReportStyles.progressContainer, { marginTop: 12 }]}>
                <View style={siteReportStyles.progressBar}>
                  <View 
                    style={[
                      siteReportStyles.progressFill,
                      { width: `${parseInt(progress)}%` }
                    ]}
                  />
                </View>
                <Text style={siteReportStyles.progressText}>{progress}%</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );

  // Render compliance section
  const renderComplianceSection = () => (
    <View style={{ padding: 16 }}>
      <View style={siteReportStyles.formContainer}>
        <View style={siteReportStyles.section}>
          <View style={siteReportStyles.sectionHeader}>
            <View style={[siteReportStyles.sectionIcon, { backgroundColor: '#EF4444' }]}>
              <Icon name="security" size={18} color="#FFFFFF" />
            </View>
            <Text style={siteReportStyles.sectionTitle}>Compliance</Text>
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Safety Compliance Report <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            <TextInput
              style={[
                siteReportStyles.input,
                siteReportStyles.textArea,
              ]}
              placeholder="Enter safety compliance details..."
              value={safetyReport}
              onChangeText={handleSafetyReportChange}
              multiline={true}
              numberOfLines={6}
              textAlignVertical="top"
              returnKeyType="done"
            />
          </View>

          {/* Material Consumption Section */}
          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Material Consumption <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            
            {/* Button to open material consumption modal */}
            <TouchableOpacity
              style={siteReportStyles.addMaterialButton}
              onPress={() => setShowMaterialModal(true)}
            >
              <Icon name="add" size={20} color="#FFFFFF" />
              <Text style={siteReportStyles.addMaterialButtonText}>
                Add Material Consumption
              </Text>
            </TouchableOpacity>
            
            {/* Display consumed materials */}
            {consumedMaterials.length > 0 && (
              <View style={siteReportStyles.consumedMaterialsContainer}>
                {consumedMaterials.map((material) => (
                  <View key={material.id} style={siteReportStyles.consumedMaterialItem}>
                    <View style={siteReportStyles.consumedMaterialInfo}>
                      <Text style={siteReportStyles.materialId}>
                        {material.item_id} - {material.item_name}
                      </Text>
                      <Text style={siteReportStyles.materialCategory}>
                        {material.category} • {material.quantity} {material.unit}
                      </Text>
                      {material.notes && (
                        <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                          Notes: {material.notes}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity 
                      style={siteReportStyles.removeConsumedButton}
                      onPress={() => handleRemoveConsumedMaterial(material.id)}
                    >
                      <Icon name="delete" size={20} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>Site Issues (Optional)</Text>
            {siteIssues.map((issue, index) => (
              <View key={index} style={siteReportStyles.issueContainer}>
                <TextInput
                  style={[
                    siteReportStyles.input,
                    siteReportStyles.issueInput,
                  ]}
                  placeholder={`Issue ${index + 1}`}
                  value={issue || ''}
                  onChangeText={(value) => handleIssueChange(index, value)}
                  returnKeyType="next"
                />
                {siteIssues.length > 1 && (
                  <TouchableOpacity 
                    style={siteReportStyles.removeIssueButton}
                    onPress={() => handleRemoveIssue(index)}
                  >
                    <Icon name="delete" size={16} color="#DC2626" />
                  </TouchableOpacity>
                )}
              </View>
            ))}
           
            {/* Add Issue Button */}
            <TouchableOpacity
              style={siteReportStyles.addIssueButton}
              onPress={() => setSiteIssues([...siteIssues, ''])}
            >
              <Icon name="add" size={16} color="#3B82F6" />
              <Text style={siteReportStyles.addIssueButtonText}>
                Add Another Issue
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );

  // Render location section
  const renderLocationSection = () => (
    <View style={{ padding: 16 }}>
      <View style={siteReportStyles.formContainer}>
        <View style={siteReportStyles.section}>
          <View style={siteReportStyles.sectionHeader}>
            <View style={[siteReportStyles.sectionIcon, { backgroundColor: '#8B5CF6' }]}>
              <Icon name="location-on" size={18} color="#FFFFFF" />
            </View>
            <Text style={siteReportStyles.sectionTitle}>Location</Text>
          </View>

          <View style={siteReportStyles.formGroup}>
            <View style={siteReportStyles.locationContainer}>
              <Icon 
                name="location-pin" 
                size={24} 
                color="#3B82F6" 
                style={siteReportStyles.locationIcon}
              />
              <View style={siteReportStyles.locationTextContainer}>
                {location.loading ? (
                  <Text style={siteReportStyles.locationText}>Fetching location...</Text>
                ) : location.latitude && location.longitude ? (
                  <>
                    <Text style={siteReportStyles.locationText}>
                      Lat: {Number(location.latitude).toFixed(6)}
                    </Text>
                    <Text style={siteReportStyles.locationText}>
                      Lng: {Number(location.longitude).toFixed(6)}
                    </Text>
                    {location.accuracy && (
                      <Text style={[siteReportStyles.locationText, { fontSize: 12, color: '#6B7280' }]}>
                        Accuracy: ±{Math.round(location.accuracy)}m
                      </Text>
                    )}
                    {location.address && (
                      <Text style={[siteReportStyles.locationText, { fontSize: 12, color: '#6B7280', marginTop: 4 }]}>
                        {location.address}
                      </Text>
                    )}
                  </>
                ) : (
                  <Text style={siteReportStyles.locationText}>
                    {location.error || 'No location captured yet'}
                  </Text>
                )}
              </View>
              <TouchableOpacity 
                style={[
                  siteReportStyles.locationButton,
                  location.loading && { backgroundColor: '#9CA3AF' }
                ]}
                onPress={handleCaptureLocation}
                disabled={location.loading}
              >
                <Icon 
                  name={location.loading ? "refresh" : "my-location"} 
                  size={16} 
                  color="#FFFFFF" 
                  style={location.loading && { transform: [{ rotate: '45deg' }] }}
                />
                <Text style={siteReportStyles.locationButtonText}>
                  {location.loading ? 'Capturing...' : (location.latitude ? 'Recapture' : 'Capture')}
                </Text>
              </TouchableOpacity>
            </View>
            
            {/* Permission Status Indicator */}
            <View style={{ 
              marginTop: 8, 
              padding: 8, 
              backgroundColor: location.permission === 'granted' ? '#DCFCE7' : '#FEF3C7', 
              borderRadius: 6,
              borderWidth: 1,
              borderColor: location.permission === 'granted' ? '#86EFAC' : '#FDE68A'
            }}>
              <Text style={{ 
                fontSize: 12, 
                color: location.permission === 'granted' ? '#065F46' : '#92400E'
              }}>
                {location.permission === 'granted' ? '✓ Location permission granted' : 
                 location.permission === 'denied' ? '✗ Location permission denied' : 
                 '⚠ Location permission pending'}
              </Text>
            </View>
            
            {location.error && !location.loading && (
              <View style={{ 
                marginTop: 12, 
                padding: 12, 
                backgroundColor: '#FEF3C7', 
                borderRadius: 8,
                borderWidth: 1,
                borderColor: '#F59E0B'
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Icon name="warning" size={18} color="#D97706" style={{ marginRight: 8 }} />
                  <Text style={{ color: '#92400E', flex: 1 }}>
                    {location.error}. Please ensure location services are enabled.
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );

  // Render photo section
  const renderPhotoSection = () => (
    <View style={{ padding: 16 }}>
      <View style={siteReportStyles.formContainer}>
        <View style={siteReportStyles.section}>
          <View style={siteReportStyles.sectionHeader}>
            <View style={[siteReportStyles.sectionIcon, { backgroundColor: '#EC4899' }]}>
              <Icon name="photo-camera" size={18} color="#FFFFFF" />
            </View>
            <Text style={siteReportStyles.sectionTitle}>Site Photo</Text>
          </View>

          <View style={siteReportStyles.formGroup}>
            <Text style={siteReportStyles.label}>
              Site Photo <Text style={siteReportStyles.requiredStar}>*</Text>
            </Text>
            <Text style={[siteReportStyles.helpText, { marginBottom: 16 }]}>
              Take a photo of the site or select one from your gallery
            </Text>
            
            <View style={siteReportStyles.photoContainer}>
              {photo ? (
                <>
                  <View style={siteReportStyles.photoPreviewContainer}>
                    <Image 
                      source={{ uri: photo.uri }} 
                      style={siteReportStyles.previewImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity 
                      style={siteReportStyles.removePhotoButton}
                      onPress={handleRemovePhoto}
                    >
                      <Icon name="delete" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                    
                    {/* Photo Details */}
                    <View style={siteReportStyles.photoDetails}>
                      <Text style={siteReportStyles.photoDetailText}>
                        Size: {photo.fileSize && photo.fileSize > 0 
                          ? `${Math.round(photo.fileSize / 1024)} KB` 
                          : 'Size unknown'}
                      </Text>
                      <Text style={siteReportStyles.photoDetailText}>
                        Taken: {photo.timestamp 
                          ? new Date(photo.timestamp).toLocaleDateString() 
                          : 'Date unknown'}
                      </Text>
                      <Text style={siteReportStyles.photoDetailText}>
                        Location: {photo.location && photo.location.latitude 
                          ? '📍 With location' 
                          : 'No location'}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={siteReportStyles.photoActionButtons}>
                    <TouchableOpacity 
                      style={[siteReportStyles.photoButton, { flex: 1, marginRight: 8 }]}
                      onPress={handleCapturePhoto}
                    >
                      <Icon name="camera-alt" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={siteReportStyles.photoButtonText}>
                        Change Photo
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[siteReportStyles.photoButton, { 
                        flex: 1, 
                        marginLeft: 8,
                        backgroundColor: '#F59E0B'
                      }]}
                      onPress={() => {
                        Alert.alert(
                          'Photo Preview',
                          `Photo Details:\n\nURI: ${photo.uri}\nName: ${photo.name || 'Unknown'}\nType: ${photo.type || 'Unknown'}\nDimensions: ${photo.width || '?'}x${photo.height || '?'}`,
                          [
                            { text: 'Close', style: 'cancel' }
                          ]
                        );
                      }}
                    >
                      <Icon name="visibility" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={siteReportStyles.photoButtonText}>
                        Details
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <View style={siteReportStyles.photoPlaceholder}>
                  <Icon 
                    name="add-a-photo" 
                    size={64} 
                    color="#D1D5DB" 
                    style={siteReportStyles.photoIcon}
                  />
                  <Text style={siteReportStyles.photoText}>
                    No photo selected
                  </Text>
                  <Text style={[siteReportStyles.photoText, { 
                    fontSize: 14, 
                    color: '#6B7280',
                    marginBottom: 24 
                  }]}>
                    Take a photo or select from gallery
                  </Text>
                  
                  <View style={siteReportStyles.photoActionButtons}>
                    <TouchableOpacity 
                      style={[siteReportStyles.photoButton, { flex: 1, marginRight: 8, flexDirection: 'row', justifyContent: 'center' }]}
                      onPress={() => handleTakePhoto()}
                    >
                      <Icon name="camera-alt" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={siteReportStyles.photoButtonText}>
                        Camera
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[siteReportStyles.photoButton, { 
                        flex: 1, 
                        marginLeft: 8,
                        backgroundColor: '#8B5CF6',
                        flexDirection: 'row',
                        justifyContent: 'center'
                      }]}
                      onPress={() => handleChooseFromGallery()}
                    >
                      <Icon name="photo-library" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={siteReportStyles.photoButtonText}>
                        Gallery
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
            
            {/* Photo Status Indicator */}
            <View style={{ 
              marginTop: 16, 
              padding: 8, 
              backgroundColor: photo ? '#DCFCE7' : '#FEF3C7', 
              borderRadius: 6,
              borderWidth: 1,
              borderColor: photo ? '#86EFAC' : '#FDE68A'
            }}>
              <Text style={{ 
                fontSize: 12, 
                color: photo ? '#065F46' : '#92400E'
              }}>
                {photo ? '✓ Photo captured successfully' : '⚠ Photo required before submission'}
              </Text>
            </View>
            
            {/* Photo Requirements */}
            <View style={{ 
              marginTop: 24, 
              padding: 12, 
              backgroundColor: '#F3F4F6', 
              borderRadius: 8 
            }}>
              <Text style={{ 
                fontSize: 12, 
                fontWeight: '600', 
                color: '#374151',
                marginBottom: 4 
              }}>
                Photo Requirements:
              </Text>
              <Text style={{ fontSize: 12, color: '#6B7280' }}>
                • Clear photo of the work site{'\n'}
                • Good lighting and focus{'\n'}
                • Shows current progress{'\n'}
                • Optional: Include workers/equipment
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  // Render review section with back to form button
  const renderReviewSection = () => {
    return (
      <View style={{ padding: 16 }}>
        <View style={siteReportStyles.formContainer}>
          <View style={siteReportStyles.section}>
            <TouchableOpacity 
              style={siteReportStyles.sectionHeader}
              onPress={() => setShowReview(!showReview)}
            >
              <View style={[siteReportStyles.sectionIcon, { backgroundColor: '#6366F1' }]}>
                <Icon name="visibility" size={18} color="#FFFFFF" />
              </View>
              <Text style={siteReportStyles.sectionTitle}>
                Review & Submit
              </Text>
              <Icon 
                name={showReview ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
                size={24} 
                color="#6B7280"
                style={{ marginLeft: 'auto' }}
              />
            </TouchableOpacity>

            {showReview && (
              <View style={siteReportStyles.reviewSection}>
                <Text style={[siteReportStyles.label, { marginBottom: 16 }]}>Review Report</Text>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Project</Text>
                  <Text style={siteReportStyles.reviewValue}>{selectedProject?.project}</Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Supervisor ID</Text>
                  <Text style={siteReportStyles.reviewValue}>{supervisorId}</Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Progress</Text>
                  <Text style={siteReportStyles.reviewValue}>{progress}%</Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Equipment Used</Text>
                  <Text style={siteReportStyles.reviewValue}>
                    {equipmentUsed && equipmentUsed.length > 50 
                      ? `${equipmentUsed.substring(0, 50)}...` 
                      : equipmentUsed || 'Not provided'}
                  </Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Weather Conditions</Text>
                  <Text style={siteReportStyles.reviewValue}>
                    {weatherConditions && weatherConditions.length > 50 
                      ? `${weatherConditions.substring(0, 50)}...` 
                      : weatherConditions || 'Not provided'}
                  </Text>
                </View>

                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Milestone</Text>
                  <Text style={siteReportStyles.reviewValue}>
                    {selectedMilestone ? formatMilestone(selectedMilestone) : 'Not selected'}
                  </Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Materials Consumed</Text>
                  <Text style={siteReportStyles.reviewValue}>
                    {consumedMaterials.length > 0 
                      ? `${consumedMaterials.length} material${consumedMaterials.length !== 1 ? 's' : ''} added` 
                      : 'No materials added'}
                  </Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Safety Compliance</Text>
                  <Text style={siteReportStyles.reviewValue}>
                    {safetyReport && safetyReport.length > 50 
                      ? `${safetyReport.substring(0, 50)}...` 
                      : safetyReport || 'Not provided'}
                  </Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Site Location</Text>
                  <Text style={siteReportStyles.reviewValue}>
                    {location 
                      ? `${location.address} (Captured)` 
                      : 'Not captured'}
                  </Text>
                </View>
                
                <View style={siteReportStyles.reviewItem}>
                  <Text style={siteReportStyles.reviewLabel}>Site Photo</Text>
                  <Text style={siteReportStyles.reviewValue}>
                    {photo ? 'Photo captured' : 'No photo captured'}
                  </Text>
                </View>
                
                {photo && (
                  <View style={[siteReportStyles.reviewItem, { flexDirection: 'column', alignItems: 'flex-start' }]}>
                    <Text style={siteReportStyles.reviewLabel}>Photo Preview</Text>
                    <Image 
                      source={{ uri: photo.uri }} 
                      style={{ 
                        width: 100, 
                        height: 100, 
                        borderRadius: 8, 
                        marginTop: 8,
                        resizeMode: 'cover'
                      }}
                    />
                  </View>
                )}
                
                {siteIssues.filter(issue => issue && issue.trim() !== '').length > 0 && (
                  <View style={siteReportStyles.reviewItem}>
                    <Text style={siteReportStyles.reviewLabel}>Site Issues</Text>
                    <Text style={siteReportStyles.reviewValue}>
                      {siteIssues.filter(issue => issue && issue.trim() !== '').join(', ')}
                    </Text>
                  </View>
                )}
              </View>
            )}
            
            {/* Back to Form Button */}
            <TouchableOpacity
              style={[siteReportStyles.backToFormButton, { marginTop: showReview ? 20 : 0 }]}
              onPress={() => setActiveSection(FORM_SECTIONS.PROJECT_SELECTION)}
            >
              <Icon name="edit" size={16} color="#3B82F6" style={{ marginRight: 8 }} />
              <Text style={siteReportStyles.backToFormButtonText}>
                Back to Form
              </Text>
            </TouchableOpacity>
            
            {/* Submit Button */}
            <TouchableOpacity
              style={[siteReportStyles.submitButton, { marginTop: 12 }]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={siteReportStyles.submitButtonText}>
                  Submit Site Report
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // Render current active section
  const renderCurrentSection = () => {
    switch (activeSection) {
      case FORM_SECTIONS.PROJECT_SELECTION:
        return renderProjectSection();
      
      case FORM_SECTIONS.DETAILS:
        return renderDetailsSection();
      
      case FORM_SECTIONS.LABOUR_USAGE:
        return renderLabourUsageSection();
      
      case FORM_SECTIONS.EQUIPMENT_WEATHER:
        return renderEquipmentWeatherSection();
      
      case FORM_SECTIONS.COMPLIANCE:
        return renderComplianceSection();
      
      case FORM_SECTIONS.LOCATION:
        return renderLocationSection();
      
      case FORM_SECTIONS.PHOTO:
        return renderPhotoSection();
      
      case FORM_SECTIONS.REVIEW:
        return renderReviewSection();
      
      default:
        return renderProjectSection();
    }
  };

  // Ref for progress indicator scrolling
  const progressScrollRef = useRef(null);

  // Auto-scroll to current section when activeSection changes
  useEffect(() => {
    if (progressScrollRef.current) {
      const sections = Object.values(FORM_SECTIONS);
      const currentIndex = sections.indexOf(activeSection);
      const scrollPosition = currentIndex * 58 - 100;
      
      setTimeout(() => {
        progressScrollRef.current?.scrollTo({
          x: Math.max(0, scrollPosition),
          animated: true,
        });
      }, 100);
    }
  }, [activeSection]);

  // Render progress indicator
  const renderProgressIndicator = () => {
    const sections = Object.values(FORM_SECTIONS);
    const currentIndex = sections.indexOf(activeSection);
    
    return (
      <View style={{ 
        paddingHorizontal: 8, 
        paddingVertical: 12,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB'
      }}>
        <ScrollView 
          ref={progressScrollRef}
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ 
            flexDirection: 'row', 
            alignItems: 'center',
            paddingHorizontal: 8,
            minWidth: '100%',
          }}
        >
          {sections.map((section, index) => (
            <View 
              key={section} 
              style={{ 
                flexDirection: 'row', 
                alignItems: 'center',
                paddingHorizontal: 4,
              }}
            >
              {/* Section Circle Indicator */}
              <View style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: index === currentIndex ? '#3B82F6' : 
                                 index < currentIndex ? '#10B981' : '#E5E7EB',
                justifyContent: 'center',
                alignItems: 'center',
                borderWidth: 2,
                borderColor: index === currentIndex ? '#2563EB' : 'transparent',
                elevation: index === currentIndex ? 2 : 0,
                shadowColor: index === currentIndex ? '#000' : 'transparent',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2,
                shadowRadius: 1,
              }}>
                <Text style={{ 
                  color: index <= currentIndex ? '#FFFFFF' : '#9CA3AF',
                  fontSize: 14,
                  fontWeight: '700'
                }}>
                  {index + 1}
                </Text>
              </View>
              
              {/* Connector line between sections */}
              {index < sections.length - 1 && (
                <View style={{
                  width: 40,
                  height: 2,
                  backgroundColor: index < currentIndex ? '#10B981' : '#E5E7EB',
                  marginHorizontal: 4,
                  borderRadius: 1,
                }} />
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {/* Progress Indicator */}
      {renderProgressIndicator()}

      {/* Single ScrollView for entire content */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView 
          ref={scrollViewRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
        >
          {renderCurrentSection()}
          {/* Add extra padding at bottom for navigation buttons */}
          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Navigation Buttons (Fixed at bottom) */}
      {activeSection !== FORM_SECTIONS.REVIEW && (
        <View style={{
          padding: 16,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          flexDirection: 'row',
          gap: 12,
        }}>
          {/* Back Button - Only show if not on first section */}
          {activeSection !== FORM_SECTIONS.PROJECT_SELECTION && (
            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: '#F3F4F6',
                borderRadius: 8,
                paddingVertical: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#D1D5DB',
              }}
              onPress={goToPreviousSection}
            >
              <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: '#374151'
              }}>
                Back
              </Text>
            </TouchableOpacity>
          )}
          
          {/* Next Button */}
          <TouchableOpacity
            style={{
              flex: activeSection === FORM_SECTIONS.PROJECT_SELECTION ? 1 : 1,
              backgroundColor: '#3B82F6',
              borderRadius: 8,
              paddingVertical: 16,
              alignItems: 'center',
              marginLeft: activeSection === FORM_SECTIONS.PROJECT_SELECTION ? 0 : 0
            }}
            onPress={handleNext}
          >
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: '#FFFFFF'
            }}>
              {activeSection === FORM_SECTIONS.PHOTO ? 'Review' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Android Date/Time Pickers */}
      {showDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={currentPickerDate}
          mode={pickerMode}
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date(2020, 0, 1)}
          maximumDate={new Date(2030, 11, 31)}
        />
      )}

      {showTimePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={currentPickerDate}
          mode="time"
          display="clock"
          onChange={handleDateChange}
          is24Hour={false} // Changed to 12-hour format
        />
      )}

      {/* iOS Modal Date/Time Picker */}
      <ModalDateTimePicker
        isVisible={showModalDateTimePicker}
        mode="datetime"
        date={currentPickerDate}
        onConfirm={handleModalDateTimeConfirm}
        onCancel={handleModalDateTimeCancel}
        minimumDate={new Date(2020, 0, 1)}
        maximumDate={new Date(2030, 11, 31)}
        is24Hour={false} // Changed to 12-hour format
        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        locale="en_US"
      />

      {/* Material Consumption Modal */}
      {showMaterialModal && (
        <Modal
          isVisible={showMaterialModal}
          onBackdropPress={() => setShowMaterialModal(false)}
          onBackButtonPress={() => setShowMaterialModal(false)}
          style={{ margin: 0, justifyContent: 'flex-end' }}
          animationIn="slideInUp"
          animationOut="slideOutDown"
          backdropOpacity={0.5}
        >
          <View style={siteReportStyles.modalContainer}>
            {/* Header */}
            <View style={siteReportStyles.modalHeader}>
              <Text style={siteReportStyles.modalTitle}>Add Material Consumption</Text>
              <TouchableOpacity
                onPress={() => setShowMaterialModal(false)}
                style={siteReportStyles.modalCloseButton}
              >
                <Icon name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Project Info */}
            {selectedProject && (
              <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
                <Text style={{ fontSize: 12, color: '#6B7280' }}>Project</Text>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>
                  {selectedProject.project} - {selectedProject.project_name}
                </Text>
              </View>
            )}

            <View style={{ maxHeight: 500 }}>
              <FlatList
        ref={materialListRef}
        data={filteredInventoryItems}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 20 }}
        ListHeaderComponent={
          <View>
            {/* Search Section */}
            <View style={siteReportStyles.modalSearchContainer}>
              <Icon name="search" size={20} color="#6B7280" style={siteReportStyles.searchIcon} />
              <TextInput
                style={siteReportStyles.modalSearchInput}
                placeholder="Search by ID, Name, or Category..."
                value={materialSearchQuery}
                onChangeText={setMaterialSearchQuery}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              siteReportStyles.materialItem,
              selectedMaterialItem?.id === item.id && { backgroundColor: '#F3F4F6' }
            ]}
            onPress={() => handleMaterialItemSelect(item)}
          >
            <View style={siteReportStyles.materialInfo}>
              <Text style={siteReportStyles.materialId}>{item.item_id}</Text>
              <Text style={siteReportStyles.materialName}>{item.item_name}</Text>
              <Text style={siteReportStyles.materialCategory}>
                {item.category} • {item.unit}
              </Text>
            </View>
            {selectedMaterialItem?.id === item.id && (
              <Icon name="check" size={20} color="#10B981" />
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={() => (
          <View style={siteReportStyles.emptyListContainer}>
            <Icon name="search-off" size={40} color="#9CA3AF" />
            <Text style={siteReportStyles.noResultsText}>
              {materialSearchQuery ? 'No materials found' : 'Loading materials...'}
            </Text>
            {materialSearchQuery && (
              <Text style={siteReportStyles.noResultsSubText}>
                Try a different search term
              </Text>
            )}
          </View>
        )}
        ListFooterComponent={
          selectedMaterialItem && (
            <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: '#E5E7EB' }}>
              <Text style={[siteReportStyles.label, { marginBottom: 12 }]}>
                Selected Material
              </Text>

              <View style={{ backgroundColor: '#F9FAFB', padding: 12, borderRadius: 8, marginBottom: 16 }}>
                <Text style={siteReportStyles.materialId}>
                  {selectedMaterialItem.item_id} - {selectedMaterialItem.item_name}
                </Text>
                <Text style={siteReportStyles.materialCategory}>
                  {selectedMaterialItem.category} • Available in {selectedMaterialItem.unit}
                </Text>
              </View>

              {/* Quantity Input */}
              <View style={{ marginBottom: 16 }}>
                <Text style={siteReportStyles.label}>
                  Quantity <Text style={siteReportStyles.requiredStar}>*</Text>
                </Text>
                <View style={siteReportStyles.quantityContainer}>
                  <TouchableOpacity 
                    style={siteReportStyles.quantityButton}
                    onPress={() => handleMaterialQuantityChange('decrement')}
                  >
                    <Icon name="remove" size={20} color="#374151" />
                  </TouchableOpacity>

                  <TextInput
                      ref={materialQuantityRef}
                      style={siteReportStyles.quantityInput}
                      value={materialQuantity}
                      onChangeText={(text) => {
                        if (validateQuantityInput(text)) {
                          setMaterialQuantity(text);
                        }
                      }}
                      keyboardType="numeric" // Changed from "decimal-pad" to "numeric"
                      textAlign="center"
                      maxLength={10}
                      onSubmitEditing={() => materialNotesRef.current?.focus()}
                      returnKeyType="next"
                    />

                  <TouchableOpacity 
                    style={siteReportStyles.quantityButton}
                    onPress={() => handleMaterialQuantityChange('increment')}
                  >
                    <Icon name="add" size={20} color="#374151" />
                  </TouchableOpacity>
                </View>
                <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
                  Unit: {selectedMaterialItem.unit}
                </Text>
              </View>

              {/* Notes Input */}
              <View style={{ marginBottom: 16 }}>
                <Text style={siteReportStyles.label}>Notes (Optional)</Text>
                <TextInput
                  ref={materialNotesRef}
                  style={siteReportStyles.notesInput}
                  placeholder="Add any notes about this material consumption..."
                  value={materialNotes}
                  onChangeText={handleMaterialNotesChange}
                  multiline={true}
                  numberOfLines={3}
                  textAlignVertical="top"
                  returnKeyType="done"
                />
        </View>

        {/* Add Button */}
        <TouchableOpacity
          style={siteReportStyles.addToConsumptionButton}
          onPress={handleAddToConsumption}
        >
          <Text style={siteReportStyles.addToConsumptionButtonText}>
            Add to Consumption List
          </Text>
        </TouchableOpacity>
      </View>
    )
  }
/>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
};

export default SiteReportForm;