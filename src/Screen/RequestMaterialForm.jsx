import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  FlatList,
  Modal,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { requestMaterialStyles } from '../styles/requestMaterialStyles';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getProjects } from "../api/project"; 
import { getInventoryItems } from "../api/inventoryService";
import { createMaterialRequest } from "../api/createMaterialRequest";

const RequestMaterialForm = ({ navigation }) => {
  // State for project selection
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(true); // Change this from refreshingProjects to loadingProjects
  
  // State for material search and selection
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  
  // State for form inputs
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [representedBy, setRepresentedBy] = useState('');
  const [requestDate, setRequestDate] = useState('');
  
  // State for input focus
  const [focusedInput, setFocusedInput] = useState(null);
  const [materials, setMaterials] = useState([]);

  useEffect(() => {
    fetchProjects(); // This will automatically refresh when component mounts
    // Set today's date as default
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0]; // YYYY-MM-DD format
    setRequestDate(formattedDate);
  }, []);

  const fetchProjects = async () => {
    try {
      setLoadingProjects(true);
      const data = await getProjects();
      setProjects(data);
    } catch (error) {
      console.log("Error loading projects:", error);
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    loadMaterials();   // Load one time on mount
  }, []);

  const loadMaterials = async () => {
    try {
      const data = await getInventoryItems();
      setMaterials(data);
    } catch (error) {
      console.error("Error loading materials:", error);
    }
  };

  // Filter materials based on search query
  const filteredMaterials = useMemo(() => {
    return materials.filter(item =>
      item.item_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.item_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, materials]);

  // Handle quantity increment/decrement
  const handleQuantityChange = (type) => {
    let currentQty = parseFloat(quantity) || 0;
    
    if (type === 'increment') {
      setQuantity((currentQty + 1).toString());
    } else if (type === 'decrement') {
      // Prevent going below 0
      const newQty = currentQty - 1;
      if (newQty >= 0) {
        setQuantity(newQty.toString());
      }
    }
  };

  // Handle material selection
  const handleMaterialSelect = (item) => {
    setSelectedMaterial(item);
    setShowMaterialModal(false);
    setSearchQuery('');
  };

  // Format date for display (optional)
  const formatDateForDisplay = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
  };

  // Handle form submission
  const handleSubmit = async () => {
    // Basic validation for all required fields
    if (!selectedProject || !selectedMaterial || !quantity || !unitPrice || !representedBy) {
      alert('Please fill in all required fields');
      return;
    }

    // Convert quantity to number and validate
    const quantityNum = parseFloat(quantity);
    const unitPriceNum = parseFloat(unitPrice);
    
    // Validate quantity
    if (isNaN(quantityNum)) {
      alert('Please enter a valid quantity');
      return;
    }
    
    if (quantityNum <= 0) {
      alert('Quantity must be greater than 0');
      return;
    }
    
    // Validate unit price
    if (isNaN(unitPriceNum)) {
      alert('Please enter a valid unit price');
      return;
    }
    
    if (unitPriceNum < 0) {
      alert('Unit price cannot be negative');
      return;
    }
    
    // Validate requested by name
    if (!/^[A-Za-z\s]+$/.test(representedBy.trim())) {
      alert('Please enter a valid name (letters and spaces only)');
      return;
    }

    // Prepare request data
    const requestData = {
      project: selectedProject.project,              // e.g. "PRJ-2025-0003"
      material_code: selectedMaterial.item_id,      // e.g. "ITM-2025-0001"
      quantity_requested: quantityNum,
      unit_price: unitPriceNum,
      material_name: selectedMaterial.item_name,    // ✔️ FIXED
      requested_by: representedBy.trim(),
      request_date: requestDate,                    // YYYY-MM-DD
    };

    try {
      console.log("📤 Sending Request:", requestData);

      const response = await createMaterialRequest(requestData);

      console.log("✔️ Material Request Submitted:", response);

      alert('Material request submitted successfully!');
      navigation.goBack();

    } catch (error) {
      console.log("❌ Error submitting material request:", error);
      alert("Failed to submit request. Please try again.");
    }
  };

  // Check if form can be submitted (date is always there, so we don't need to check it)
  const canSubmit = selectedProject && selectedMaterial && quantity && unitPrice && representedBy;

  // Render material item for FlatList
  const renderMaterialItem = ({ item }) => (
    <TouchableOpacity
      style={requestMaterialStyles.materialItem}
      onPress={() => handleMaterialSelect(item)}
    >
      <View style={requestMaterialStyles.materialInfo}>
        <Text style={requestMaterialStyles.materialId}>{item.item_id}</Text>
        <Text style={requestMaterialStyles.materialName}>{item.item_name}</Text>
        <Text style={requestMaterialStyles.materialStock}>
          {item.category} 
        </Text>
      </View>
      <Icon name="chevron-right" size={20} color="#6B7280" />
    </TouchableOpacity>
  );

  // Render empty state for FlatList
  const renderEmptyList = () => (
    <View style={requestMaterialStyles.emptyListContainer}>
      <Icon name="search-off" size={40} color="#9CA3AF" />
      <Text style={requestMaterialStyles.noResultsText}>
        No materials found
      </Text>
      <Text style={requestMaterialStyles.noResultsSubText}>
        Try a different search term
      </Text>
    </View>
  );

  // Render project section
  const renderProjectSection = () => (
    <View style={[requestMaterialStyles.section, { position: 'relative', minHeight: 200 }]}>
      <Text style={requestMaterialStyles.sectionTitle}>
        Select Project <Text style={requestMaterialStyles.requiredStar}>*</Text>
      </Text>

      {/* Show loading indicator while projects are loading */}
      {loadingProjects ? (
        <View style={{
          height: 150,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#F9FAFB',
          borderRadius: 8,
          marginTop: 8,
        }}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={{ marginTop: 12, color: '#6B7280' }}>
            Loading projects...
          </Text>
        </View>
      ) : (
        <ScrollView 
          style={requestMaterialStyles.projectListContainer}
          showsVerticalScrollIndicator={true}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {projects.length === 0 ? (
            <View style={{
              padding: 40,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F9FAFB',
              borderRadius: 8,
            }}>
              <Icon name="folder-off" size={48} color="#9CA3AF" />
              <Text style={{ 
                marginTop: 12, 
                color: '#6B7280', 
                fontSize: 14, 
                textAlign: 'center' 
              }}>
                No projects available
              </Text>
            </View>
          ) : (
            projects.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  requestMaterialStyles.projectItem,
                  selectedProject?.id === item.id &&
                  requestMaterialStyles.projectItemSelected
                ]}
                onPress={() => setSelectedProject(item)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={requestMaterialStyles.projectId}>{item.project}</Text>
                  <Text style={requestMaterialStyles.projectName}>{item.project_name}</Text>
                </View>

                {selectedProject?.id === item.id && (
                  <Icon name="check-circle" size={20} color="#10B981" />
                )}
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );

  // Hidden date field component (not rendered in UI but keeps the state)
  const HiddenDateField = () => {
    // This component won't render anything, just maintains the date state
    return null;
  };

  // Render form section
  const renderFormSection = () => {
    if (!selectedProject) return null;
    
    return (
      <View style={requestMaterialStyles.formContainer}>
        {/* Hidden Date Field - maintains state but not visible */}
        <HiddenDateField />
        
        {/* Project Field (Read-only) */}
        {selectedProject && (
          <View style={requestMaterialStyles.formGroup}>
            <Text style={requestMaterialStyles.label}>Project</Text>
            <Text style={requestMaterialStyles.readOnlyField}>
              {selectedProject.project} - {selectedProject.project_name}
            </Text>
          </View>
        )}

        {/* Material Selection Section */}
        <View style={requestMaterialStyles.formGroup}>
          <Text style={requestMaterialStyles.label}>
            Select Item <Text style={requestMaterialStyles.requiredStar}>*</Text>
          </Text>
          
          {/* Selected Material Display */}
          {selectedMaterial ? (
            <TouchableOpacity
              style={requestMaterialStyles.materialInput}
              onPress={() => setShowMaterialModal(true)}
            >
              <View style={{ flex: 1 }}>
                <Text style={requestMaterialStyles.materialId}>
                  {selectedMaterial.item_id} - {selectedMaterial.item_name}
                </Text>
              </View>
              <Icon name="edit" size={18} color="#6B7280" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={requestMaterialStyles.materialInput}
              onPress={() => setShowMaterialModal(true)}
            >
              <Text style={{ color: '#9CA3AF', flex: 1 }}>
                Tap to select material
              </Text>
              <Icon name="arrow-drop-down" size={24} color="#6B7280" />
            </TouchableOpacity>
          )}
        </View>

        {/* Request Details Section */}
        <View style={requestMaterialStyles.section}>
          <Text style={requestMaterialStyles.sectionTitle}>
            Request Details <Text style={requestMaterialStyles.requiredStar}>*</Text>
          </Text>

          {/* Quantity */}
          <View style={requestMaterialStyles.formGroup}>
            <Text style={requestMaterialStyles.label}>
              Quantity <Text style={requestMaterialStyles.requiredStar}>*</Text>
            </Text>
            <View style={requestMaterialStyles.quantityContainer}>
              <TouchableOpacity 
                style={requestMaterialStyles.quantityButton}
                onPress={() => handleQuantityChange('decrement')}
              >
                <Icon name="remove" size={20} color="#374151" />
              </TouchableOpacity>
              
              <TextInput
                style={[
                  requestMaterialStyles.input,
                  requestMaterialStyles.numericInput,
                  { flex: 1, marginHorizontal: 8 },
                  focusedInput === 'quantity' && requestMaterialStyles.inputFocused
                ]}
                placeholder="Enter quantity"
                value={quantity}
                onChangeText={(text) => {
                  // Allow empty string, positive numbers, and 0
                  if (text === '' || /^\d*\.?\d*$/.test(text)) {
                    setQuantity(text);
                  }
                }}
                onFocus={() => setFocusedInput('quantity')}
                onBlur={() => {
                  setFocusedInput(null);
                  // Validate on blur - set to 0 if empty or negative
                  const qty = parseFloat(quantity);
                  if (isNaN(qty) || qty < 0) {
                    setQuantity('0');
                  }
                }}
                keyboardType="decimal-pad"
              />
              
              <TouchableOpacity 
                style={requestMaterialStyles.quantityButton}
                onPress={() => handleQuantityChange('increment')}
              >
                <Icon name="add" size={20} color="#374151" />
              </TouchableOpacity>
            </View>
            {selectedMaterial && (
              <Text style={requestMaterialStyles.unitText}>
                Unit: {selectedMaterial.unit}
              </Text>
            )}
          </View>

          {/* Unit Price */}
          <View style={requestMaterialStyles.formGroup}>
            <Text style={requestMaterialStyles.label}>
              Unit Price <Text style={requestMaterialStyles.requiredStar}>*</Text>
            </Text>
            <View style={requestMaterialStyles.unitContainer}>
              <TextInput
                style={[
                  requestMaterialStyles.input,
                  requestMaterialStyles.numericInput,
                  { flex: 1 },
                  focusedInput === 'unitPrice' && requestMaterialStyles.inputFocused
                ]}
                placeholder="0.00"
                value={unitPrice}
                onChangeText={(text) => {
                  // Allow empty string, numbers with decimal point
                  // Regex allows: empty string, numbers, decimal numbers
                  // ^\d*\.?\d*$ - allows digits, optional decimal point, optional digits after decimal
                  if (text === '' || /^\d*\.?\d*$/.test(text)) {
                    // Limit to 2 decimal places
                    if (text.includes('.')) {
                      const parts = text.split('.');
                      if (parts[1] && parts[1].length > 2) {
                        return; // Don't update if more than 2 decimal places
                      }
                    }
                    setUnitPrice(text);
                  }
                }}
                onFocus={() => setFocusedInput('unitPrice')}
                onBlur={() => {
                  setFocusedInput(null);
                  // Validate on blur - set to 0 if empty or negative
                  const price = parseFloat(unitPrice);
                  if (isNaN(price) || price < 0) {
                    setUnitPrice('0.00');
                  } else if (price >= 0 && unitPrice !== '') {
                    // Format to 2 decimal places
                    setUnitPrice(price.toFixed(2));
                  }
                }}
                keyboardType="decimal-pad"
              />
              <Text style={requestMaterialStyles.unitText}>
                per {selectedMaterial?.unit || 'unit'}
              </Text>
            </View>
          </View>

          {/* Requested By */}
          <View style={requestMaterialStyles.formGroup}>
            <Text style={requestMaterialStyles.label}>
              Requested By <Text style={requestMaterialStyles.requiredStar}>*</Text>
            </Text>
            <TextInput
              style={[
                requestMaterialStyles.input,
                focusedInput === 'representedBy' && requestMaterialStyles.inputFocused
              ]}
              placeholder="Enter your name"
              value={representedBy}
              onChangeText={(text) => {
                // Allow only letters and spaces
                // ^[A-Za-z\s]*$ - allows empty string, letters, and spaces
                if (/^[A-Za-z\s]*$/.test(text)) {
                  setRepresentedBy(text);
                }
              }}
              onFocus={() => setFocusedInput('representedBy')}
              onBlur={() => {
                setFocusedInput(null);
                // Trim whitespace and capitalize first letter of each word
                if (representedBy.trim()) {
                  const formattedName = representedBy
                    .trim()
                    .split(' ')
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                    .join(' ');
                  setRepresentedBy(formattedName);
                }
              }}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            requestMaterialStyles.submitButton,
            !canSubmit && requestMaterialStyles.submitButtonDisabled
          ]}
          onPress={handleSubmit}
          disabled={!canSubmit}
        >
          <Text style={requestMaterialStyles.submitButtonText}>
            Submit Request
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={requestMaterialStyles.safeArea}>
      {/* Material Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showMaterialModal}
        onRequestClose={() => setShowMaterialModal(false)}
      >
        <View style={requestMaterialStyles.modalOverlay}>
          <View style={requestMaterialStyles.modalContainer}>
            {/* Header */}
            <View style={requestMaterialStyles.modalHeader}>
              <Text style={requestMaterialStyles.modalTitle}>Select Material</Text>
              <TouchableOpacity
                onPress={() => setShowMaterialModal(false)}
                style={requestMaterialStyles.modalCloseButton}
              >
                <Icon name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={requestMaterialStyles.modalSearchContainer}>
              <Icon name="search" size={20} color="#6B7280" style={requestMaterialStyles.searchIcon} />
              <TextInput
                style={requestMaterialStyles.modalSearchInput}
                placeholder="Search by ID, Name, or Category..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* List */}
            <FlatList
              data={filteredMaterials}
              renderItem={renderMaterialItem}
              keyExtractor={(item) => item.id.toString()}
              ListEmptyComponent={renderEmptyList}
              contentContainerStyle={{ paddingLeft: 16 }}
            />
          </View>
        </View>
      </Modal>

      {/* ScrollView for the entire form */}
      <ScrollView 
        style={requestMaterialStyles.container}
        contentContainerStyle={requestMaterialStyles.contentContainer}
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
        bounces={true}
        alwaysBounceVertical={true}
      >
        {renderProjectSection()}
        {renderFormSection()}
        {/* Add extra space at bottom for better scrolling */}
        <View style={{ height: 50 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

export default RequestMaterialForm;