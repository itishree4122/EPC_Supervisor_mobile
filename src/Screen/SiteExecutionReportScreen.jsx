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
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { siteExecutionStyles } from '../styles/siteExecutionStyles';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getSiteExecution } from '../api/siteExecutionApi';

const SiteExecutionReportScreen = ({ navigation }) => {
  const [reports, setReports] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'on track', 'delayed', 'behind'
  const [selectedReport, setSelectedReport] = useState(null);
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

  // Fetch site execution data
  const fetchSiteExecutionData = async () => {
  try {
    setError(null);
    const data = await getSiteExecution();
    
    if (data && Array.isArray(data)) {
      // ✅ REVERSED SORTING: Most recent first (based on created_at)
      const sortedData = [...data].sort((a, b) => {
        // Parse dates safely
        const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
        const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
        
        // Handle invalid dates
        if (isNaN(dateA.getTime())) return 1;
        if (isNaN(dateB.getTime())) return -1;
        
        // ✅ REVERSED: Sort descending (newest first = most recent at top)
        return dateB.getTime() - dateA.getTime();
      });
      
      setReports(sortedData);
    } else {
      throw new Error('Invalid response format');
    }
  } catch (err) {
    setError(err.message || 'Failed to fetch site execution reports');
    console.error('Error fetching site execution data:', err);
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};

  // Initial fetch
  useEffect(() => {
    fetchSiteExecutionData();
  }, []);

  // Handle pull-to-refresh
  const onRefresh = () => {
    setRefreshing(true);
    fetchSiteExecutionData();
  };

  // Format date to YYYY-MM-DD
  const formatDate = (date) => {
    if (!date) return '';
    return date.toISOString().split('T')[0];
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

  // Format time for display
  const formatTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Parse date string to Date object
  const parseDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString);
  };

  // Open URL in browser
  const openUrl = async (url) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        console.log("Can't open URL:", url);
      }
    } catch (error) {
      console.error('Error opening URL:', error);
    }
  };

  // Filter reports based on search, filter, and date range
  const filteredReports = reports.filter(report => {
    // Search filter
    const matchesSearch = 
      report.site_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.daily_progress_report_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.project?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.site_supervisor_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.work_completed?.toLowerCase().includes(searchQuery.toLowerCase());

    // Status filter
    const matchesFilter = filter === 'all' || 
                         report.site_execution_status?.toLowerCase() === filter.toLowerCase();
    
    // Date range filter
    let matchesDateRange = true;
    if (showDateRangeFilter && startDate && endDate) {
      const reportDate = parseDate(report.created_at);
      if (reportDate) {
        matchesDateRange = reportDate >= startDate && reportDate <= endDate;
      } else {
        matchesDateRange = false;
      }
    }
    
    return matchesSearch && matchesFilter && matchesDateRange;
  });

  // Calculate statistics
  const calculateStats = () => {
    const stats = {
      total: filteredReports.length,
      onTrack: filteredReports.filter(r => r.site_execution_status?.toLowerCase() === 'on track').length,
      delayed: filteredReports.filter(r => r.site_execution_status?.toLowerCase() === 'delayed').length,
      behind: filteredReports.filter(r => r.site_execution_status?.toLowerCase() === 'behind').length,
      sunny: filteredReports.filter(r => r.weather_conditions?.toLowerCase() === 'sunny').length,
      rainy: filteredReports.filter(r => r.weather_conditions?.toLowerCase() === 'rainy').length,
      otherWeather: filteredReports.filter(r => {
        const weather = r.weather_conditions?.toLowerCase();
        return weather && weather !== 'sunny' && weather !== 'rainy';
      }).length,
      avgProgress: filteredReports.reduce((sum, r) => sum + (r.progress_percent || 0), 0) / (filteredReports.length || 1),
      totalWorkers: filteredReports.reduce((sum, r) => {
        const workers = r.labour_usage?.reduce((labourSum, labour) => labourSum + (labour.number_of_workers || 0), 0) || 0;
        return sum + workers;
      }, 0),
    };
    return stats;
  };

  // Get status badge style
  const getStatusStyle = (status) => {
    if (!status) return siteExecutionStyles.onTrackStatus;
    switch (status.toLowerCase()) {
      case 'on track':
        return siteExecutionStyles.onTrackStatus;
      case 'delayed':
        return siteExecutionStyles.delayedStatus;
      case 'behind':
        return siteExecutionStyles.behindStatus;
      default:
        return siteExecutionStyles.onTrackStatus;
    }
  };

  // Get weather badge style
  const getWeatherStyle = (weather) => {
    if (!weather) return siteExecutionStyles.cloudyWeather;
    switch (weather.toLowerCase()) {
      case 'sunny':
        return siteExecutionStyles.sunnyWeather;
      case 'rainy':
        return siteExecutionStyles.rainyWeather;
      default:
        return siteExecutionStyles.cloudyWeather;
    }
  };

  // Parse material consumption - improved to handle multiple materials
  const parseMaterialConsumption = (materialData) => {
  if (!materialData) return [];
  
  try {
    // Handle JSON string format
    if (typeof materialData === 'string') {
      // Try to parse as JSON first
      try {
        const parsed = JSON.parse(materialData);
        if (Array.isArray(parsed)) {
          return parsed.map((item, index) => ({
            id: item.item || item.item_id || `MAT-${index + 1}`,
            name: item.item_name || 'Unknown Material',
            quantity: item.quantity_used || item.quantity || 0,
            notes: item.notes || '',
            unit: item.unit || 'units'
          }));
        }
      } catch (jsonError) {
        console.log('Not a JSON string, trying other formats');
      }
      
      // Handle string format with multiple materials
      const materials = [];
      const materialEntries = materialData.split(/(?:\r?\n|\s*;\s*)/);
      
      materialEntries.forEach(entry => {
        if (entry.trim()) {
          const parts = entry.split('. Notes: ');
          const mainPart = parts[0].trim();
          const note = parts[1] || '';
          
          if (mainPart.includes(':')) {
            const [materialIdName, quantity] = mainPart.split(': ');
            const [materialId, ...materialNameParts] = materialIdName.split(' - ');
            const materialName = materialNameParts.join(' - ').trim();
            
            materials.push({
              id: materialId?.trim(),
              name: materialName || 'Unknown Material',
              quantity: parseInt(quantity) || 0,
              notes: note.trim(),
              unit: 'units'
            });
          }
        }
      });
      
      return materials;
    }
    
    // Handle already parsed array
    if (Array.isArray(materialData)) {
      return materialData.map((item, index) => ({
        id: item.item || item.item_id || `MAT-${index + 1}`,
        name: item.item_name || 'Unknown Material',
        quantity: item.quantity_used || item.quantity || 0,
        notes: item.notes || '',
        unit: item.unit || 'units'
      }));
    }
    
    return [];
  } catch (error) {
    console.error('Error parsing material:', error);
    return [];
  }
};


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

  // Render report card
  const renderReportCard = ({ item }) => {
    const materials = parseMaterialConsumption(item.material_consumption);

    return (
      <View style={siteExecutionStyles.reportCard}>
        {/* Header */}
        <View style={siteExecutionStyles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={siteExecutionStyles.siteId}>{item.site_id}</Text>
            <Text style={siteExecutionStyles.reportId}>{item.daily_progress_report_id}</Text>
          </View>
          <View style={[siteExecutionStyles.statusBadge, getStatusStyle(item.site_execution_status)]}>
            <Text style={{ fontSize: 12, fontWeight: '500' }}>
              {item.site_execution_status || 'On Track'}
            </Text>
          </View>
        </View>

        {/* Progress */}
        <View style={siteExecutionStyles.progressContainer}>
          <View style={siteExecutionStyles.progressLabel}>
            <Text style={siteExecutionStyles.progressText}>Progress</Text>
            <Text style={siteExecutionStyles.progressText}>{item.progress_percent || 0}%</Text>
          </View>
          <View style={siteExecutionStyles.progressBar}>
            <View 
              style={[
                siteExecutionStyles.progressFill, 
                { width: `${item.progress_percent || 0}%` }
              ]} 
            />
          </View>
        </View>

        {/* Details */}
        <View style={siteExecutionStyles.detailsContainer}>
          <View style={siteExecutionStyles.detailRow}>
            <Text style={siteExecutionStyles.detailLabel}>Project</Text>
            <Text style={siteExecutionStyles.detailValue}>{item.project || 'N/A'}</Text>
          </View>
          
          <View style={siteExecutionStyles.detailRow}>
            <Text style={siteExecutionStyles.detailLabel}>Weather</Text>
            <View style={[siteExecutionStyles.weatherBadge, getWeatherStyle(item.weather_conditions)]}>
              <Text style={{ fontSize: 11, fontWeight: '500' }}>
                {item.weather_conditions || 'N/A'}
              </Text>
            </View>
          </View>
          
          <View style={siteExecutionStyles.detailRow}>
            <Text style={siteExecutionStyles.detailLabel}>Work Completed</Text>
            <Text style={siteExecutionStyles.detailValue} numberOfLines={2}>
              {item.work_completed || 'No details'}
            </Text>
          </View>
        </View>

        {/* Labour Usage */}
        {item.labour_usage && item.labour_usage.length > 0 && (
          <View style={siteExecutionStyles.labourSection}>
            <Text style={siteExecutionStyles.sectionTitle}>Labour Usage</Text>
            {item.labour_usage.slice(0, 2).map((labour, index) => (
              <View key={index} style={siteExecutionStyles.labourItem}>
                <Text style={siteExecutionStyles.labourText}>
                  {labour.number_of_workers} workers
                </Text>
                <Text style={siteExecutionStyles.labourText}>
                  {labour.work_hours} hours
                </Text>
              </View>
            ))}
            {item.labour_usage.length > 2 && (
              <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
                +{item.labour_usage.length - 2} more labour entries
              </Text>
            )}
          </View>
        )}

        {/* Material Consumption */}
        {materials.length > 0 && materials.some(m => m.name !== 'Unknown Material') && (
  <View style={siteExecutionStyles.modalSection}>
    <Text style={siteExecutionStyles.modalSectionTitle}>Material Consumption</Text>
    
    {/* Table Header */}
    <View style={siteExecutionStyles.materialTableHeader}>
      <Text style={[siteExecutionStyles.materialTableCell, { flex: 2 }]}>Item ID</Text>
      <Text style={[siteExecutionStyles.materialTableCell, { flex: 3 }]}>Item Name</Text>
      <Text style={[siteExecutionStyles.materialTableCell, { flex: 1, textAlign: 'right' }]}>Qty</Text>
    </View>
    
    {/* Table Rows */}
        {materials
          .filter(material => material.name !== 'Unknown Material' && material.quantity > 0)
          .map((material, index) => (
            <View 
              key={index} 
              style={[
                siteExecutionStyles.materialTableRow,
                { borderBottomWidth: index === materials.length - 1 ? 0 : 1 }
              ]}
            >
              <Text 
                style={[siteExecutionStyles.materialTableCell, { flex: 2, fontSize: 13 }]} 
                numberOfLines={1}
              >
                {material.id}
              </Text>
              <Text 
                style={[siteExecutionStyles.materialTableCell, { flex: 3, fontSize: 13 }]} 
                numberOfLines={2}
              >
                {material.name}
              </Text>
              <Text 
                style={[
                  siteExecutionStyles.materialTableCell, 
                  { 
                    flex: 1, 
                    textAlign: 'right', 
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#3B82F6'
                  }
                ]}
              >
                {material.quantity}
              </Text>
            </View>
          ))}
        
        {/* Notes section */}
        {materials.some(material => material.notes) && (
          <View style={{ marginTop: 12 }}>
            <Text style={[siteExecutionStyles.modalLabel, { marginBottom: 6 }]}>Notes:</Text>
            {materials
              .filter(material => material.notes)
              .map((material, index) => (
                <View key={index} style={{ marginBottom: 4 }}>
                  <Text style={{ fontSize: 12, color: '#6B7280' }}>
                    <Text style={{ fontWeight: '500' }}>{material.name}: </Text>
                    {material.notes}
                  </Text>
                </View>
              ))}
          </View>
        )}
        
        {/* Total */}
        {materials.length > 0 && (
          <View style={[siteExecutionStyles.modalDetailRow, { borderTopWidth: 1, marginTop: 8, paddingTop: 8 }]}>
            <Text style={[siteExecutionStyles.modalLabel, { fontWeight: '600' }]}>Total Materials</Text>
            <Text style={[siteExecutionStyles.modalValue, { fontWeight: '600', color: '#10B981' }]}>
              {materials.filter(m => m.quantity > 0).length} items
            </Text>
          </View>
        )}
      </View>
    )}

        {/* Photo Evidence as Link */}
        {item.photo_evidence && (
          <View style={siteExecutionStyles.photoContainer}>
            <Text style={siteExecutionStyles.photoLabel}>Photo Evidence</Text>
            <TouchableOpacity onPress={() => openUrl(item.photo_evidence)}>
              <Text style={siteExecutionStyles.photoLink}>
                View Photo Evidence →
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Footer */}
        <View style={siteExecutionStyles.cardFooter}>
          <View>
            <Text style={siteExecutionStyles.supervisorInfo}>
              Supervisor: {item.site_supervisor_id}
            </Text>
            <Text style={siteExecutionStyles.dateInfo}>
              {formatDisplayDate(item.created_at)}
            </Text>
          </View>
          <TouchableOpacity 
            style={siteExecutionStyles.viewDetailsButton}
            onPress={() => {
              setSelectedReport(item);
              setShowDetailsModal(true);
            }}
          >
            <Text style={siteExecutionStyles.viewDetailsText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Render details modal
  const renderDetailsModal = () => {
    if (!selectedReport) return null;

    const materials = parseMaterialConsumption(selectedReport.material_consumption);

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={showDetailsModal}
        onRequestClose={() => setShowDetailsModal(false)}
      >
        <View style={siteExecutionStyles.modalContainer}>
          <View style={siteExecutionStyles.modalContent}>
            {/* Modal Header */}
            <View style={siteExecutionStyles.modalHeader}>
              <Text style={siteExecutionStyles.modalTitle}>Daily Progress Report</Text>
              <TouchableOpacity 
                style={siteExecutionStyles.closeButton}
                onPress={() => setShowDetailsModal(false)}
              >
                <Icon name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Basic Information */}
              <View style={siteExecutionStyles.modalSection}>
                <Text style={siteExecutionStyles.modalSectionTitle}>Basic Information</Text>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Site ID</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {selectedReport.site_id}
                  </Text>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>DPR ID</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {selectedReport.daily_progress_report_id}
                  </Text>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Project</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {selectedReport.project}
                  </Text>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Supervisor</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {selectedReport.site_supervisor_id}
                  </Text>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Status</Text>
                  <View style={[siteExecutionStyles.statusBadge, getStatusStyle(selectedReport.site_execution_status)]}>
                    <Text style={{ fontSize: 12, fontWeight: '500' }}>
                      {selectedReport.site_execution_status || 'On Track'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Progress */}
              <View style={siteExecutionStyles.modalSection}>
                <Text style={siteExecutionStyles.modalSectionTitle}>Progress Details</Text>
                
                <View style={siteExecutionStyles.progressContainer}>
                  <View style={siteExecutionStyles.progressLabel}>
                    <Text style={siteExecutionStyles.progressText}>Progress Percentage</Text>
                    <Text style={[siteExecutionStyles.progressText, { fontWeight: '600' }]}>
                      {selectedReport.progress_percent || 0}%
                    </Text>
                  </View>
                  <View style={siteExecutionStyles.progressBar}>
                    <View 
                      style={[
                        siteExecutionStyles.progressFill, 
                        { width: `${selectedReport.progress_percent || 0}%` }
                      ]} 
                    />
                  </View>
                </View>
                
                <View style={{ marginTop: 12 }}>
                  <Text style={[siteExecutionStyles.modalLabel, { marginBottom: 6 }]}>
                    Work Completed
                  </Text>
                  <View style={siteExecutionStyles.notesContainer}>
                    <Text style={siteExecutionStyles.notesText}>
                      {selectedReport.work_completed || 'No details provided'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Site Conditions */}
              <View style={siteExecutionStyles.modalSection}>
                <Text style={siteExecutionStyles.modalSectionTitle}>Site Conditions</Text>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Weather</Text>
                  <View style={[siteExecutionStyles.weatherBadge, getWeatherStyle(selectedReport.weather_conditions)]}>
                    <Text style={{ fontSize: 11, fontWeight: '500' }}>
                      {selectedReport.weather_conditions || 'N/A'}
                    </Text>
                  </View>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Equipment Used</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {selectedReport.equipment_used || 'None'}
                  </Text>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Safety Compliance</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {selectedReport.safety_compliance_report || 'None'}
                  </Text>
                </View>
              </View>

              {/* Labour Usage Details */}
              {selectedReport.labour_usage && selectedReport.labour_usage.length > 0 && (
                <View style={siteExecutionStyles.modalSection}>
                  <Text style={siteExecutionStyles.modalSectionTitle}>Labour Usage</Text>
                  {selectedReport.labour_usage.map((labour, index) => (
                    <View 
                      key={index} 
                      style={[
                        siteExecutionStyles.modalDetailRow,
                        { borderBottomWidth: index === selectedReport.labour_usage.length - 1 ? 0 : 1 }
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827' }}>
                          Labour Resource #{labour.labour_resource}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                          Date: {formatDisplayDate(labour.date)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={siteExecutionStyles.modalValue}>
                          {labour.number_of_workers} workers
                        </Text>
                        <Text style={{ fontSize: 12, color: '#6B7280' }}>
                          {labour.work_hours} hours
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Material Consumption Details */}
              {materials.length > 0 && (
                <View style={siteExecutionStyles.modalSection}>
                  <Text style={siteExecutionStyles.modalSectionTitle}>Material Consumption</Text>
                  {materials.map((material, index) => (
                    <View 
                      key={index} 
                      style={[
                        siteExecutionStyles.modalDetailRow,
                        { borderBottomWidth: index === materials.length - 1 ? 0 : 1 }
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827' }}>
                          {material.name}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                          ID: {material.id}
                        </Text>
                        {material.note && (
                          <Text style={{ fontSize: 12, color: '#6B7280', fontStyle: 'italic', marginTop: 2 }}>
                            Note: {material.note}
                          </Text>
                        )}
                      </View>
                      <Text style={[siteExecutionStyles.modalValue, { color: '#3B82F6', fontWeight: '600' }]}>
                        {material.quantity} units
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Site Issues */}
              {selectedReport.site_issues && (
                <View style={siteExecutionStyles.modalSection}>
                  <Text style={siteExecutionStyles.modalSectionTitle}>Site Issues</Text>
                  <View style={siteExecutionStyles.notesContainer}>
                    <Text style={siteExecutionStyles.notesText}>
                      {selectedReport.site_issues}
                    </Text>
                  </View>
                </View>
              )}

              {/* Photo Evidence as Link */}
              {selectedReport.photo_evidence && (
                <View style={siteExecutionStyles.modalSection}>
                  <Text style={siteExecutionStyles.modalSectionTitle}>Photo Evidence</Text>
                  <TouchableOpacity 
                    style={siteExecutionStyles.linkButton}
                    onPress={() => openUrl(selectedReport.photo_evidence)}
                  >
                    <Icon name="photo" size={18} color="#3B82F6" />
                    <Text style={siteExecutionStyles.linkText}>View Photo Evidence</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Timestamps */}
              <View style={siteExecutionStyles.modalSection}>
                <Text style={siteExecutionStyles.modalSectionTitle}>Timestamps</Text>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Check-in Time</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {formatTime(selectedReport.checkin_time)}
                  </Text>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Check-out Time</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {selectedReport.checkout_time ? formatTime(selectedReport.checkout_time) : 'Not checked out'}
                  </Text>
                </View>
                
                <View style={siteExecutionStyles.modalDetailRow}>
                  <Text style={siteExecutionStyles.modalLabel}>Report Date</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {formatDisplayDate(selectedReport.created_at)}
                  </Text>
                </View>
                
                <View style={[siteExecutionStyles.modalDetailRow, { borderBottomWidth: 0 }]}>
                  <Text style={siteExecutionStyles.modalLabel}>Location Time</Text>
                  <Text style={siteExecutionStyles.modalValue}>
                    {formatTime(selectedReport.location_timestamp)}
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
      <SafeAreaView style={siteExecutionStyles.safeArea}>
        <View style={[siteExecutionStyles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={{ marginTop: 16, color: '#6B7280' }}>Loading site execution reports...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView style={siteExecutionStyles.safeArea}>
        <View style={[siteExecutionStyles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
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
            onPress={fetchSiteExecutionData}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '500' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const stats = calculateStats();

  return (
    <SafeAreaView style={siteExecutionStyles.safeArea}>
      <ScrollView 
        style={siteExecutionStyles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3B82F6']}
          />
        }
      >
        

        <View style={siteExecutionStyles.contentContainer}>
          
          {/* Search Bar */}
          <View style={siteExecutionStyles.searchContainer}>
            <TextInput
              style={[
                siteExecutionStyles.searchInput,
                focusedInput === 'search' && siteExecutionStyles.searchInputFocused
              ]}
              placeholder="Search by site ID, DPR ID, project, or supervisor..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setFocusedInput('search')}
              onBlur={() => setFocusedInput(null)}
            />
          </View>

          {/* Filter Buttons */}
          <View style={siteExecutionStyles.filterContainer}>
            <TouchableOpacity 
              style={[
                siteExecutionStyles.filterButton,
                filter === 'all' && siteExecutionStyles.filterButtonActive
              ]}
              onPress={() => setFilter('all')}
            >
              <Text style={[
                siteExecutionStyles.filterText,
                filter === 'all' && siteExecutionStyles.filterTextActive
              ]}>
                All
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                siteExecutionStyles.filterButton,
                filter === 'on track' && siteExecutionStyles.filterButtonActive
              ]}
              onPress={() => setFilter('on track')}
            >
              <Text style={[
                siteExecutionStyles.filterText,
                filter === 'on track' && siteExecutionStyles.filterTextActive
              ]}>
                On Track
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                siteExecutionStyles.filterButton,
                filter === 'delayed' && siteExecutionStyles.filterButtonActive
              ]}
              onPress={() => setFilter('delayed')}
            >
              <Text style={[
                siteExecutionStyles.filterText,
                filter === 'delayed' && siteExecutionStyles.filterTextActive
              ]}>
                Delayed
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                siteExecutionStyles.filterButton,
                filter === 'behind' && siteExecutionStyles.filterButtonActive
              ]}
              onPress={() => setFilter('behind')}
            >
              <Text style={[
                siteExecutionStyles.filterText,
                filter === 'behind' && siteExecutionStyles.filterTextActive
              ]}>
                Behind
              </Text>
            </TouchableOpacity>
          </View>

          {/* Summary Stats */}
          <View style={siteExecutionStyles.summaryContainer}>
            <Text style={siteExecutionStyles.summaryTitle}>Summary Overview</Text>
            <View style={siteExecutionStyles.statsContainer}>
              <View style={siteExecutionStyles.statCard}>
                <Text style={siteExecutionStyles.statValue}>{stats.total}</Text>
                <Text style={siteExecutionStyles.statLabel}>Total Reports</Text>
              </View>
              <View style={siteExecutionStyles.statCard}>
                <Text style={siteExecutionStyles.statValue}>{Math.round(stats.avgProgress)}%</Text>
                <Text style={siteExecutionStyles.statLabel}>Avg Progress</Text>
              </View>
              <View style={siteExecutionStyles.statCard}>
                <Text style={siteExecutionStyles.statValue}>{stats.totalWorkers}</Text>
                <Text style={siteExecutionStyles.statLabel}>Workers</Text>
              </View>
            </View>
            
            <View style={siteExecutionStyles.weatherStats}>
              <View style={siteExecutionStyles.weatherStat}>
                <Text style={siteExecutionStyles.weatherCount}>{stats.sunny}</Text>
                <Text style={siteExecutionStyles.weatherLabel}>Sunny</Text>
              </View>
              <View style={siteExecutionStyles.weatherStat}>
                <Text style={siteExecutionStyles.weatherCount}>{stats.rainy}</Text>
                <Text style={siteExecutionStyles.weatherLabel}>Rainy</Text>
              </View>
              <View style={siteExecutionStyles.weatherStat}>
                <Text style={siteExecutionStyles.weatherCount}>{stats.otherWeather}</Text>
                <Text style={siteExecutionStyles.weatherLabel}>Other</Text>
              </View>
            </View>
          </View>

          {/* Date Range Filter Toggle */}
          <TouchableOpacity 
            style={siteExecutionStyles.dateFilterToggle}
            onPress={toggleDateRangeFilter}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon 
                name={showDateRangeFilter ? "expand-less" : "expand-more"} 
                size={20} 
                color="#3B82F6" 
              />
              <Text style={siteExecutionStyles.dateFilterToggleText}>
                {showDateRangeFilter ? 'Hide Date Range Filter' : 'Show Date Range Filter'}
              </Text>
            </View>
            {startDate && endDate && (
              <View style={siteExecutionStyles.activeDateFilterBadge}>
                <Text style={{ fontSize: 10, color: '#FFFFFF' }}>Active</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Date Range Filter Section */}
          {showDateRangeFilter && (
            <View style={siteExecutionStyles.dateRangeContainer}>
              <Text style={siteExecutionStyles.dateRangeTitle}>Filter by Report Date</Text>
              
              <View style={siteExecutionStyles.dateInputsContainer}>
                {/* Start Date */}
                <View style={siteExecutionStyles.dateInputWrapper}>
                  <Text style={siteExecutionStyles.dateInputLabel}>From Date</Text>
                  <TouchableOpacity 
                    style={siteExecutionStyles.dateInput}
                    onPress={() => setShowStartDatePicker(true)}
                  >
                    <Text style={siteExecutionStyles.dateInputText}>
                      {formatDate(tempStartDate)}
                    </Text>
                    <Icon name="calendar-today" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                {/* End Date */}
                <View style={siteExecutionStyles.dateInputWrapper}>
                  <Text style={siteExecutionStyles.dateInputLabel}>To Date</Text>
                  <TouchableOpacity 
                    style={siteExecutionStyles.dateInput}
                    onPress={() => setShowEndDatePicker(true)}
                  >
                    <Text style={siteExecutionStyles.dateInputText}>
                      {formatDate(tempEndDate)}
                    </Text>
                    <Icon name="calendar-today" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Date Range Actions */}
              <View style={siteExecutionStyles.dateRangeActions}>
                <TouchableOpacity 
                  style={siteExecutionStyles.dateRangeButton}
                  onPress={applyDateRangeFilter}
                >
                  <Text style={siteExecutionStyles.dateRangeButtonText}>Apply Filter</Text>
                </TouchableOpacity>
                
                {(startDate || endDate) && (
                  <TouchableOpacity 
                    style={[siteExecutionStyles.dateRangeButton, siteExecutionStyles.dateRangeClearButton]}
                    onPress={clearDateRangeFilter}
                  >
                    <Text style={siteExecutionStyles.dateRangeClearButtonText}>Clear Filter</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Selected Date Range Display */}
              {(startDate && endDate) && (
                <View style={siteExecutionStyles.selectedDateRange}>
                  <Text style={siteExecutionStyles.selectedDateRangeText}>
                    Showing reports from {formatDate(startDate)} to {formatDate(endDate)}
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

          {/* Reports List */}
          <View style={{ marginTop: 16 }}>
            <View style={siteExecutionStyles.listHeader}>
              <Text style={siteExecutionStyles.sectionTitle}>
                Daily Progress Reports ({filteredReports.length})
              </Text>
              {(startDate && endDate) && (
                <TouchableOpacity onPress={clearDateRangeFilter}>
                  <Text style={siteExecutionStyles.clearFilterText}>Clear Date Filter</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {filteredReports.length > 0 ? (
              <FlatList
                data={filteredReports}
                renderItem={renderReportCard}
                keyExtractor={(item) => item.id.toString()}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={siteExecutionStyles.emptyState}>
                <Icon name="assignment" size={64} color="#9CA3AF" />
                <Text style={siteExecutionStyles.emptyStateText}>
                  {searchQuery || (startDate && endDate) 
                    ? 'No reports found matching your filters' 
                    : 'No site execution reports available'}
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

export default SiteExecutionReportScreen;