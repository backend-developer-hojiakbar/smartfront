import { Organization, CallRequest, MoistureSensor, WasteBin, Truck, Facility, AirSensor, SOSColumn, ConstructionSite, LightPole, Bus, EcoViolation } from '../types';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Helper function to get auth token from localStorage
const getAuthToken = (): string | null => {
  return localStorage.getItem('authToken');
};

// Define types for API responses
interface ApiResponse<T> {
  data: T;
  status: number;
  message?: string;
}

// Helper function to make API requests
const makeRequest = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  // Get the auth token
  const token = getAuthToken();
  
  const defaultOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      // Add authentication headers if token exists
      ...(token && { 'Authorization': `Token ${token}` }),
    },
  };

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      // If it's a 401 error, remove the invalid token
      if (response.status === 401) {
        localStorage.removeItem('authToken');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
};

// API service for all entities
export const ApiService = {
  // Organizations
  getOrganizations: (): Promise<Organization[]> => 
    makeRequest<Organization[]>('/organizations/'),
  
  getOrganization: (id: string): Promise<Organization> => 
    makeRequest<Organization>(`/organizations/${id}/`),
  
  createOrganization: (org: Organization): Promise<Organization> => 
    makeRequest<Organization>('/organizations/', { method: 'POST', body: JSON.stringify(org) }),
  
  updateOrganization: (id: string, org: Organization): Promise<Organization> => 
    makeRequest<Organization>(`/organizations/${id}/`, { method: 'PUT', body: JSON.stringify(org) }),
  
  deleteOrganization: (id: string): Promise<void> => 
    makeRequest<void>(`/organizations/${id}/`, { method: 'DELETE' }),

  // Call Requests (Tickets)
  getCallRequests: (): Promise<CallRequest[]> => 
    makeRequest<CallRequest[]>('/call-requests/'),
  
  getCallRequest: (id: string): Promise<CallRequest> => 
    makeRequest<CallRequest>(`/call-requests/${id}/`),
  
  createCallRequest: (ticket: CallRequest): Promise<CallRequest> => 
    makeRequest<CallRequest>('/call-requests/', { method: 'POST', body: JSON.stringify(ticket) }),
  
  updateCallRequest: (id: string, ticket: CallRequest): Promise<CallRequest> => 
    makeRequest<CallRequest>(`/call-requests/${id}/`, { method: 'PUT', body: JSON.stringify(ticket) }),
  
  deleteCallRequest: (id: string): Promise<void> => 
    makeRequest<void>(`/call-requests/${id}/`, { method: 'DELETE' }),

  // Moisture Sensors
  getMoistureSensors: (): Promise<MoistureSensor[]> => 
    makeRequest<MoistureSensor[]>('/moisture-sensors/'),
  
  getMoistureSensor: (id: string): Promise<MoistureSensor> => 
    makeRequest<MoistureSensor>(`/moisture-sensors/${id}/`),
  
  createMoistureSensor: (sensor: MoistureSensor): Promise<MoistureSensor> => 
    makeRequest<MoistureSensor>('/moisture-sensors/', { method: 'POST', body: JSON.stringify(sensor) }),
  
  updateMoistureSensor: (id: string, sensor: MoistureSensor): Promise<MoistureSensor> => 
    makeRequest<MoistureSensor>(`/moisture-sensors/${id}/`, { method: 'PUT', body: JSON.stringify(sensor) }),
  
  deleteMoistureSensor: (id: string): Promise<void> => 
    makeRequest<void>(`/moisture-sensors/${id}/`, { method: 'DELETE' }),

  // Waste Bins
  getWasteBins: (): Promise<WasteBin[]> => 
    makeRequest<WasteBin[]>('/waste-bins/'),
  
  getWasteBin: (id: string): Promise<WasteBin> => 
    makeRequest<WasteBin>(`/waste-bins/${id}/`),
  
  createWasteBin: (bin: WasteBin): Promise<WasteBin> => 
    makeRequest<WasteBin>('/waste-bins/', { method: 'POST', body: JSON.stringify(bin) }),
  
  updateWasteBin: (id: string, bin: WasteBin): Promise<WasteBin> => 
    makeRequest<WasteBin>(`/waste-bins/${id}/`, { method: 'PUT', body: JSON.stringify(bin) }),
  
  deleteWasteBin: (id: string): Promise<void> => 
    makeRequest<void>(`/waste-bins/${id}/`, { method: 'DELETE' }),

  // Trucks
  getTrucks: (): Promise<Truck[]> => 
    makeRequest<Truck[]>('/trucks/'),
  
  getTruck: (id: string): Promise<Truck> => 
    makeRequest<Truck>(`/trucks/${id}/`),
  
  createTruck: (truck: Truck): Promise<Truck> => 
    makeRequest<Truck>('/trucks/', { method: 'POST', body: JSON.stringify(truck) }),
  
  updateTruck: (id: string, truck: Truck): Promise<Truck> => 
    makeRequest<Truck>(`/trucks/${id}/`, { method: 'PUT', body: JSON.stringify(truck) }),
  
  deleteTruck: (id: string): Promise<void> => 
    makeRequest<void>(`/trucks/${id}/`, { method: 'DELETE' }),

  // Facilities
  getFacilities: (): Promise<Facility[]> => 
    makeRequest<Facility[]>('/facilities/'),
  
  getFacility: (id: string): Promise<Facility> => 
    makeRequest<Facility>(`/facilities/${id}/`),
  
  createFacility: (facility: Facility): Promise<Facility> => 
    makeRequest<Facility>('/facilities/', { method: 'POST', body: JSON.stringify(facility) }),
  
  updateFacility: (id: string, facility: Facility): Promise<Facility> => 
    makeRequest<Facility>(`/facilities/${id}/`, { method: 'PUT', body: JSON.stringify(facility) }),
  
  deleteFacility: (id: string): Promise<void> => 
    makeRequest<void>(`/facilities/${id}/`, { method: 'DELETE' }),

  // Air Sensors
  getAirSensors: (): Promise<AirSensor[]> => 
    makeRequest<AirSensor[]>('/air-sensors/'),
  
  getAirSensor: (id: string): Promise<AirSensor> => 
    makeRequest<AirSensor>(`/air-sensors/${id}/`),
  
  createAirSensor: (sensor: AirSensor): Promise<AirSensor> => 
    makeRequest<AirSensor>('/air-sensors/', { method: 'POST', body: JSON.stringify(sensor) }),
  
  updateAirSensor: (id: string, sensor: AirSensor): Promise<AirSensor> => 
    makeRequest<AirSensor>(`/air-sensors/${id}/`, { method: 'PUT', body: JSON.stringify(sensor) }),
  
  deleteAirSensor: (id: string): Promise<void> => 
    makeRequest<void>(`/air-sensors/${id}/`, { method: 'DELETE' }),

  // SOS Columns
  getSosColumns: (): Promise<SOSColumn[]> => 
    makeRequest<SOSColumn[]>('/sos-columns/'),
  
  getSosColumn: (id: string): Promise<SOSColumn> => 
    makeRequest<SOSColumn>(`/sos-columns/${id}/`),
  
  createSosColumn: (column: SOSColumn): Promise<SOSColumn> => 
    makeRequest<SOSColumn>('/sos-columns/', { method: 'POST', body: JSON.stringify(column) }),
  
  updateSosColumn: (id: string, column: SOSColumn): Promise<SOSColumn> => 
    makeRequest<SOSColumn>(`/sos-columns/${id}/`, { method: 'PUT', body: JSON.stringify(column) }),
  
  deleteSosColumn: (id: string): Promise<void> => 
    makeRequest<void>(`/sos-columns/${id}/`, { method: 'DELETE' }),

  // Construction Sites
  getConstructionSites: (): Promise<ConstructionSite[]> => 
    makeRequest<ConstructionSite[]>('/construction-sites/'),
  
  getConstructionSite: (id: string): Promise<ConstructionSite> => 
    makeRequest<ConstructionSite>(`/construction-sites/${id}/`),
  
  createConstructionSite: (site: ConstructionSite): Promise<ConstructionSite> => 
    makeRequest<ConstructionSite>('/construction-sites/', { method: 'POST', body: JSON.stringify(site) }),
  
  updateConstructionSite: (id: string, site: ConstructionSite): Promise<ConstructionSite> => 
    makeRequest<ConstructionSite>(`/construction-sites/${id}/`, { method: 'PUT', body: JSON.stringify(site) }),
  
  deleteConstructionSite: (id: string): Promise<void> => 
    makeRequest<void>(`/construction-sites/${id}/`, { method: 'DELETE' }),

  // Light Poles
  getLightPoles: (): Promise<LightPole[]> => 
    makeRequest<LightPole[]>('/light-poles/'),
  
  getLightPole: (id: string): Promise<LightPole> => 
    makeRequest<LightPole>(`/light-poles/${id}/`),
  
  createLightPole: (pole: LightPole): Promise<LightPole> => 
    makeRequest<LightPole>('/light-poles/', { method: 'POST', body: JSON.stringify(pole) }),
  
  updateLightPole: (id: string, pole: LightPole): Promise<LightPole> => 
    makeRequest<LightPole>(`/light-poles/${id}/`, { method: 'PUT', body: JSON.stringify(pole) }),
  
  deleteLightPole: (id: string): Promise<void> => 
    makeRequest<void>(`/light-poles/${id}/`, { method: 'DELETE' }),

  // Buses
  getBuses: (): Promise<Bus[]> => 
    makeRequest<Bus[]>('/buses/'),
  
  getBus: (id: string): Promise<Bus> => 
    makeRequest<Bus>(`/buses/${id}/`),
  
  createBus: (bus: Bus): Promise<Bus> => 
    makeRequest<Bus>('/buses/', { method: 'POST', body: JSON.stringify(bus) }),
  
  updateBus: (id: string, bus: Bus): Promise<Bus> => 
    makeRequest<Bus>(`/buses/${id}/`, { method: 'PUT', body: JSON.stringify(bus) }),
  
  deleteBus: (id: string): Promise<void> => 
    makeRequest<void>(`/buses/${id}/`, { method: 'DELETE' }),

  // Eco Violations
  getEcoViolations: (): Promise<EcoViolation[]> => 
    makeRequest<EcoViolation[]>('/eco-violations/'),
  
  getEcoViolation: (id: string): Promise<EcoViolation> => 
    makeRequest<EcoViolation>(`/eco-violations/${id}/`),
  
  createEcoViolation: (violation: EcoViolation): Promise<EcoViolation> => 
    makeRequest<EcoViolation>('/eco-violations/', { method: 'POST', body: JSON.stringify(violation) }),
  
  updateEcoViolation: (id: string, violation: EcoViolation): Promise<EcoViolation> => 
    makeRequest<EcoViolation>(`/eco-violations/${id}/`, { method: 'PUT', body: JSON.stringify(violation) }),
  
  deleteEcoViolation: (id: string): Promise<void> => 
    makeRequest<void>(`/eco-violations/${id}/`, { method: 'DELETE' }),
  
  // Dashboard stats
  getDashboardStats: (): Promise<any> => 
    makeRequest<any>('/dashboard/stats/'),
  
  // Search functionality
  searchEntities: (query: string, type?: string): Promise<any> => 
    makeRequest<any>(`/search/?q=${encodeURIComponent(query)}${type ? `&type=${type}` : ''}`),
};