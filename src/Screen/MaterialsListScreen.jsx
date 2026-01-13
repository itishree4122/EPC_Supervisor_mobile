import React, { useState, useEffect } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { materialsListStyles } from '../styles/materialsListStyles';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getProjectWiseProcurement } from "../api/getProjectWiseProcurement";

const MaterialsListScreen = ({ navigation }) => {
  const [procurementData, setProcurementData] = useState([]);
  const [flattenedMaterials, setFlattenedMaterials] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'approved', 'rejected'
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [focusedInput, setFocusedInput] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  
  // Date range filter states
  const [showDateRangeFilter, setShowDateRangeFilter] = useState(false);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(new Date());
  const [tempEndDate, setTempEndDate] = useState(new Date());

  // Fetch procurement data
  const fetchProcurementData = async () => {
  try {
    setError(null);
    const response = await getProjectWiseProcurement();
    
    // Process the API response
    if (response && Array.isArray(response)) {
      // Sort projects by their latest procurement date
      const sortedResponse = [...response].sort((projectA, projectB) => {
        // Get the latest date from procurements in each project
        const getLatestDate = (procurements) => {
          if (!procurements || !Array.isArray(procurements) || procurements.length === 0) {
            return new Date(0);
          }
          
          const dates = procurements
            .map(p => p.updated_at || p.created_at || p.request_date)
            .filter(Boolean)
            .map(dateStr => new Date(dateStr))
            .filter(date => !isNaN(date.getTime()));
            
          if (dates.length === 0) return new Date(0);
          return new Date(Math.max(...dates.map(d => d.getTime())));
        };
        
        const latestDateA = getLatestDate(projectA.procurements);
        const latestDateB = getLatestDate(projectB.procurements);
        
        // Sort descending (projects with newest procurements first)
        return latestDateB.getTime() - latestDateA.getTime();
      });
      
      setProcurementData(sortedResponse);
      
      // Flatten and sort individual materials by MOST RECENT FIRST
      const flattened = sortedResponse.flatMap(project => 
        project.procurements.map(procurement => ({
          ...procurement,
          project_id: project.project_id,
          total_cost: project.total_cost,
          project_status: project.project_status
        }))
      ).sort((a, b) => {
        // Priority 1: Use updated_at (most recent update)
        // Priority 2: Use created_at (creation time)
        // Priority 3: Use request_date (request date)
        
        const dateA = a.updated_at || a.created_at || a.request_date;
        const dateB = b.updated_at || b.created_at || b.request_date;
        
        const parsedDateA = dateA ? new Date(dateA) : new Date(0);
        const parsedDateB = dateB ? new Date(dateB) : new Date(0);
        
        // Handle invalid dates
        if (isNaN(parsedDateA.getTime())) return 1;
        if (isNaN(parsedDateB.getTime())) return -1;
        
        // ✅ Sort in DESCENDING order (newest first)
        return parsedDateB.getTime() - parsedDateA.getTime();
      });
      
      setFlattenedMaterials(flattened);
    } else {
      throw new Error('Invalid response format');
    }
  } catch (err) {
    setError(err.message || 'Failed to fetch procurement data');
    console.error('Error fetching procurement data:', err);
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};

  // Initial fetch
  useEffect(() => {
    fetchProcurementData();
  }, []);

  // Handle pull-to-refresh
  const onRefresh = () => {
    setRefreshing(true);
    fetchProcurementData();
  };

  // Format date to YYYY-MM-DD
  const formatDate = (date) => {
    if (!date) return '';
    return date.toISOString().split('T')[0];
  };

  // Parse date string to Date object
  const parseDate = (dateString) => {
    if (!dateString) return null;
    const parts = dateString.split('-');
    return new Date(parts[0], parts[1] - 1, parts[2]);
  };

  // Format date for display
  const formatDisplayDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Filter materials based on search, filter, and date range
  const filteredMaterials = flattenedMaterials.filter(material => {
    // Search filter
    const matchesSearch = 
      material.material_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      material.procurement_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      material.project_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      material.requested_by?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Status filter
    const matchesFilter = filter === 'all' || 
                         (filter === 'pending' && material.approval_status === 'Pending') ||
                         (filter === 'approved' && material.approval_status === 'Approved') ||
                         (filter === 'rejected' && material.approval_status === 'Rejected');
    
    // Date range filter
    let matchesDateRange = true;
    if (showDateRangeFilter && startDate && endDate) {
      const requestDate = parseDate(material.request_date);
      if (requestDate) {
        matchesDateRange = requestDate >= startDate && requestDate <= endDate;
      } else {
        matchesDateRange = false;
      }
    }
    
    return matchesSearch && matchesFilter && matchesDateRange;
  });

  // Handle start date change
  const handleStartDateChange = (event, selectedDate) => {
    setShowStartDatePicker(false);
    if (selectedDate) {
      setTempStartDate(selectedDate);
    }
  };

  // Handle end date change
  const handleEndDateChange = (event, selectedDate) => {
    setShowEndDatePicker(false);
    if (selectedDate) {
      setTempEndDate(selectedDate);
    }
  };

  // Apply date range filter
  const applyDateRangeFilter = () => {
    setStartDate(new Date(tempStartDate.setHours(0, 0, 0, 0)));
    setEndDate(new Date(tempEndDate.setHours(23, 59, 59, 999)));
  };

  // Clear date range filter
  const clearDateRangeFilter = () => {
    setStartDate(null);
    setEndDate(null);
  };

  // Toggle date range filter
  const toggleDateRangeFilter = () => {
    if (!showDateRangeFilter) {
      // Initialize dates when opening filter
      const today = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      
      setTempStartDate(thirtyDaysAgo);
      setTempEndDate(today);
    }
    setShowDateRangeFilter(!showDateRangeFilter);
  };

  // Get status badge style
  const getStatusStyle = (status) => {
    if (!status) return {};
    switch (status.toLowerCase()) {
      case 'pending':
        return materialsListStyles.pendingStatus;
      case 'approved':
        return materialsListStyles.approvedStatus;
      case 'rejected':
        return materialsListStyles.rejectedStatus;
      default:
        return {};
    }
  };

  // Get payment status style
  const getPaymentStatusStyle = (paymentStatus) => {
    if (!paymentStatus) return {};
    switch (paymentStatus.toLowerCase()) {
      case 'paid':
        return materialsListStyles.paidStatus;
      case 'pending':
        return materialsListStyles.pendingPaymentStatus;
      case 'overdue':
        return materialsListStyles.overdueStatus;
      default:
        return {};
    }
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return '₹0';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `₹${numAmount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  // Handle material selection for details view
  const handleViewDetails = (material) => {
    setSelectedMaterial(material);
    setShowDetailsModal(true);
  };

  // Render material card
  const renderMaterialCard = ({ item }) => (
    <View style={materialsListStyles.materialCard}>
      {/* Header */}
      <View style={materialsListStyles.materialHeader}>
        <Text style={materialsListStyles.materialName} numberOfLines={1}>
          {item.material_name || 'Unnamed Material'}
        </Text>
        <View style={[materialsListStyles.statusBadge, getStatusStyle(item.approval_status)]}>
          <Text style={{ fontSize: 12, fontWeight: '500' }}>
            {item.approval_status || 'Pending'}
          </Text>
        </View>
      </View>

      {/* Details */}
      <View style={materialsListStyles.materialDetails}>
        <View style={materialsListStyles.detailRow}>
          <Text style={materialsListStyles.detailLabel}>Quantity</Text>
          <Text style={materialsListStyles.detailValue}>
            {item.quantity_requested || 0} units
          </Text>
        </View>
        
        <View style={materialsListStyles.detailRow}>
          <Text style={materialsListStyles.detailLabel}>Unit Price</Text>
          <Text style={materialsListStyles.detailValue}>
            {formatCurrency(item.unit_price)}
          </Text>
        </View>
        
        <View style={materialsListStyles.detailRow}>
          <Text style={materialsListStyles.detailLabel}>Total</Text>
          <Text style={[materialsListStyles.detailValue, { color: '#3B82F6', fontWeight: '600' }]}>
            {formatCurrency(item.total_cost)}
          </Text>
        </View>
        
        <View style={materialsListStyles.detailRow}>
          <Text style={materialsListStyles.detailLabel}>Request Date</Text>
          <Text style={materialsListStyles.detailValue}>
            {item.request_date ? formatDisplayDate(item.request_date) : 'Unknown date'}
          </Text>
        </View>
        
        {/* Display last updated time */}
        <View style={materialsListStyles.detailRow}>
          <Text style={materialsListStyles.detailLabel}>Last Updated</Text>
          <Text style={[materialsListStyles.detailValue, { fontSize: 11, color: '#6B7280' }]}>
            {item.updated_at ? formatDisplayDate(item.updated_at) : ''}
          </Text>
        </View>
      </View>

      {/* Payment Status */}
      <View style={materialsListStyles.paymentStatusContainer}>
        <Text style={[materialsListStyles.detailLabel, { marginRight: 8 }]}>Payment:</Text>
        <View style={[materialsListStyles.paymentStatusBadge, getPaymentStatusStyle(item.payment_status)]}>
          <Text style={{ fontSize: 12, fontWeight: '500' }}>
            {item.payment_status || 'Pending'}
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View style={materialsListStyles.materialFooter}>
        <View>
          <Text style={materialsListStyles.requestedBy}>
            Requested by: {item.requested_by || 'Unknown'}
          </Text>
          <Text style={materialsListStyles.projectText}>
            Project: {item.project_id || 'N/A'}
          </Text>
        </View>
        <TouchableOpacity 
          style={materialsListStyles.viewDetailsButton}
          onPress={() => handleViewDetails(item)}
        >
          <Text style={materialsListStyles.viewDetailsText}>View Details</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Render details modal
  const renderDetailsModal = () => {
    if (!selectedMaterial) return null;

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={showDetailsModal}
        onRequestClose={() => setShowDetailsModal(false)}
      >
        <View style={materialsListStyles.modalContainer}>
          <View style={materialsListStyles.modalContent}>
            {/* Modal Header */}
            <View style={materialsListStyles.modalHeader}>
              <Text style={materialsListStyles.modalTitle}>Material Request Details</Text>
              <TouchableOpacity 
                style={materialsListStyles.closeButton}
                onPress={() => setShowDetailsModal(false)}
              >
                <Icon name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Basic Information */}
              <View style={materialsListStyles.modalSection}>
                <Text style={materialsListStyles.modalSectionTitle}>Basic Information</Text>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Procurement ID</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.procurement_id}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Material Name</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.material_name}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Material Code</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.material_code}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Project</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.project_id}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Project Status</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.project_status}
                  </Text>
                </View>
              </View>

              {/* Quantity & Pricing */}
              <View style={materialsListStyles.modalSection}>
                <Text style={materialsListStyles.modalSectionTitle}>Quantity & Pricing</Text>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Quantity Requested</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.quantity_requested || 0} units
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Unit Price</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {formatCurrency(selectedMaterial.unit_price)}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Total Cost</Text>
                  <Text style={[materialsListStyles.modalValue, { color: '#3B82F6', fontWeight: '600' }]}>
                    {formatCurrency(selectedMaterial.total_cost)}
                  </Text>
                </View>
              </View>

              {/* Dates & Status */}
              <View style={materialsListStyles.modalSection}>
                <Text style={materialsListStyles.modalSectionTitle}>Dates & Status</Text>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Request Date</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.request_date ? formatDisplayDate(selectedMaterial.request_date) : 'Not set'}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Expected Delivery</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.expected_delivery_date ? formatDisplayDate(selectedMaterial.expected_delivery_date) : 'Not set'}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Created At</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.created_at ? formatDisplayDate(selectedMaterial.created_at) : 'N/A'}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Last Updated</Text>
                  <Text style={[materialsListStyles.modalValue, { fontWeight: '600', color: '#059669' }]}>
                    {selectedMaterial.updated_at ? formatDisplayDate(selectedMaterial.updated_at) : 'N/A'}
                  </Text>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Approval Status</Text>
                  <View style={[materialsListStyles.statusBadge, getStatusStyle(selectedMaterial.approval_status)]}>
                    <Text style={{ fontSize: 12, fontWeight: '500' }}>
                      {selectedMaterial.approval_status}
                    </Text>
                  </View>
                </View>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Payment Status</Text>
                  <View style={[materialsListStyles.paymentStatusBadge, getPaymentStatusStyle(selectedMaterial.payment_status)]}>
                    <Text style={{ fontSize: 12, fontWeight: '500' }}>
                      {selectedMaterial.payment_status}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Request Details */}
              <View style={materialsListStyles.modalSection}>
                <Text style={materialsListStyles.modalSectionTitle}>Request Details</Text>
                
                <View style={materialsListStyles.modalDetailRow}>
                  <Text style={materialsListStyles.modalLabel}>Requested By</Text>
                  <Text style={materialsListStyles.modalValue}>
                    {selectedMaterial.requested_by}
                  </Text>
                </View>
              </View>

              
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  // Loading state
  if (loading) {
    return (
      <SafeAreaView style={materialsListStyles.safeArea}>
        <View style={[materialsListStyles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={{ marginTop: 16, color: '#6B7280' }}>Loading materials...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView style={materialsListStyles.safeArea}>
        <View style={[materialsListStyles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
          <Icon name="error-outline" size={64} color="#EF4444" />
          <Text style={{ marginTop: 16, color: '#EF4444', fontSize: 16, textAlign: 'center' }}>
            Error: {error}
          </Text>
          <TouchableOpacity 
            style={{
              marginTop: 20,
              paddingHorizontal: 20,
              paddingVertical: 10,
              backgroundColor: '#3B82F6',
              borderRadius: 8,
            }}
            onPress={fetchProcurementData}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '500' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={materialsListStyles.safeArea}>
      <ScrollView 
        style={materialsListStyles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3B82F6']}
          />
        }
      >
        <View style={materialsListStyles.contentContainer}>
          
          {/* Search Bar */}
          <View style={materialsListStyles.searchContainer}>
            <TextInput
              style={[
                materialsListStyles.searchInput,
                focusedInput === 'search' && materialsListStyles.searchInputFocused
              ]}
              placeholder="Search by material name, procurement ID, or project..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setFocusedInput('search')}
              onBlur={() => setFocusedInput(null)}
            />
          </View>

          {/* Filter Buttons */}
          <View style={materialsListStyles.filterContainer}>
            <TouchableOpacity 
              style={[
                materialsListStyles.filterButton,
                filter === 'all' && materialsListStyles.filterButtonActive
              ]}
              onPress={() => setFilter('all')}
            >
              <Text style={[
                materialsListStyles.filterText,
                filter === 'all' && materialsListStyles.filterTextActive
              ]}>
                All
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                materialsListStyles.filterButton,
                filter === 'pending' && materialsListStyles.filterButtonActive
              ]}
              onPress={() => setFilter('pending')}
            >
              <Text style={[
                materialsListStyles.filterText,
                filter === 'pending' && materialsListStyles.filterTextActive
              ]}>
                Pending
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                materialsListStyles.filterButton,
                filter === 'approved' && materialsListStyles.filterButtonActive
              ]}
              onPress={() => setFilter('approved')}
            >
              <Text style={[
                materialsListStyles.filterText,
                filter === 'approved' && materialsListStyles.filterTextActive
              ]}>
                Approved
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                materialsListStyles.filterButton,
                filter === 'rejected' && materialsListStyles.filterButtonActive
              ]}
              onPress={() => setFilter('rejected')}
            >
              <Text style={[
                materialsListStyles.filterText,
                filter === 'rejected' && materialsListStyles.filterTextActive
              ]}>
                Rejected
              </Text>
            </TouchableOpacity>
          </View>

          {/* Date Range Filter Toggle */}
          <TouchableOpacity 
            style={materialsListStyles.dateFilterToggle}
            onPress={toggleDateRangeFilter}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon 
                name={showDateRangeFilter ? "expand-less" : "expand-more"} 
                size={20} 
                color="#3B82F6" 
              />
              <Text style={materialsListStyles.dateFilterToggleText}>
                {showDateRangeFilter ? 'Hide Date Range Filter' : 'Show Date Range Filter'}
              </Text>
            </View>
            {startDate && endDate && (
              <View style={materialsListStyles.activeDateFilterBadge}>
                <Text style={{ fontSize: 10, color: '#FFFFFF' }}>Active</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Date Range Filter Section */}
          {showDateRangeFilter && (
            <View style={materialsListStyles.dateRangeContainer}>
              <Text style={materialsListStyles.dateRangeTitle}>Filter by Request Date</Text>
              
              <View style={materialsListStyles.dateInputsContainer}>
                {/* Start Date */}
                <View style={materialsListStyles.dateInputWrapper}>
                  <Text style={materialsListStyles.dateInputLabel}>From Date</Text>
                  <TouchableOpacity 
                    style={materialsListStyles.dateInput}
                    onPress={() => setShowStartDatePicker(true)}
                  >
                    <Text style={materialsListStyles.dateInputText}>
                      {formatDate(tempStartDate)}
                    </Text>
                    <Icon name="calendar-today" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                {/* End Date */}
                <View style={materialsListStyles.dateInputWrapper}>
                  <Text style={materialsListStyles.dateInputLabel}>To Date</Text>
                  <TouchableOpacity 
                    style={materialsListStyles.dateInput}
                    onPress={() => setShowEndDatePicker(true)}
                  >
                    <Text style={materialsListStyles.dateInputText}>
                      {formatDate(tempEndDate)}
                    </Text>
                    <Icon name="calendar-today" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Date Range Actions */}
              <View style={materialsListStyles.dateRangeActions}>
                <TouchableOpacity 
                  style={materialsListStyles.dateRangeButton}
                  onPress={applyDateRangeFilter}
                >
                  <Text style={materialsListStyles.dateRangeButtonText}>Apply Filter</Text>
                </TouchableOpacity>
                
                {(startDate || endDate) && (
                  <TouchableOpacity 
                    style={[materialsListStyles.dateRangeButton, materialsListStyles.dateRangeClearButton]}
                    onPress={clearDateRangeFilter}
                  >
                    <Text style={materialsListStyles.dateRangeClearButtonText}>Clear Filter</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Selected Date Range Display */}
              {(startDate && endDate) && (
                <View style={materialsListStyles.selectedDateRange}>
                  <Text style={materialsListStyles.selectedDateRangeText}>
                    Showing requests from {formatDate(startDate)} to {formatDate(endDate)}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Date Pickers */}
          {showStartDatePicker && (
            <DateTimePicker
              value={tempStartDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleStartDateChange}
              maximumDate={tempEndDate}
            />
          )}

          {showEndDatePicker && (
            <DateTimePicker
              value={tempEndDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleEndDateChange}
              minimumDate={tempStartDate}
              maximumDate={new Date()}
            />
          )}

          {/* Summary Stats */}
          {procurementData.length > 0 && (
            <View style={materialsListStyles.summaryContainer}>
              <Text style={materialsListStyles.summaryTitle}>Project Summary</Text>
              {procurementData.map(project => (
                <View key={project.project_id} style={materialsListStyles.projectSummaryCard}>
                  <View style={materialsListStyles.projectSummaryHeader}>
                    <Text style={materialsListStyles.projectId}>{project.project_id}</Text>
                    <Text style={materialsListStyles.projectStatus}>{project.project_status}</Text>
                  </View>
                  <View style={materialsListStyles.projectSummaryDetails}>
                    <Text style={materialsListStyles.projectDetailText}>
                      Total Procurements: {project.procurements?.length || 0}
                    </Text>
                    <Text style={materialsListStyles.projectDetailText}>
                      Total Cost: {formatCurrency(project.total_cost)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Materials List */}
          <View style={{ marginTop: 16 }}>
            <View style={materialsListStyles.listHeader}>
              <Text style={materialsListStyles.sectionTitle}>
                All Material Requests ({filteredMaterials.length})
              </Text>
              {(startDate && endDate) && (
                <TouchableOpacity onPress={clearDateRangeFilter}>
                  <Text style={materialsListStyles.clearFilterText}>Clear Date Filter</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {filteredMaterials.length > 0 ? (
              <FlatList
                data={filteredMaterials}
                renderItem={renderMaterialCard}
                keyExtractor={(item) => item.id?.toString() || item.procurement_id}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={materialsListStyles.emptyState}>
                <Icon name="inventory" size={64} color="#9CA3AF" />
                <Text style={materialsListStyles.emptyStateText}>
                  {searchQuery || (startDate && endDate) 
                    ? 'No materials found matching your filters' 
                    : 'No materials available'}
                </Text>
                {(searchQuery || (startDate && endDate)) && (
                  <TouchableOpacity 
                    style={{ marginTop: 16 }}
                    onPress={() => {
                      setSearchQuery('');
                      clearDateRangeFilter();
                    }}
                  >
                    <Text style={{ color: '#3B82F6', fontSize: 14 }}>Clear All Filters</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Details Modal */}
      {renderDetailsModal()}
    </SafeAreaView>
  );
};

export default MaterialsListScreen;