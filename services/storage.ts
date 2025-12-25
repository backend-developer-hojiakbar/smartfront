import { Organization, CallRequest, MoistureSensor, WasteBin, Truck, Facility, AirSensor, SOSColumn, ConstructionSite, LightPole, Bus, EcoViolation } from '../types';
import { MOCK_ORGANIZATIONS, generateCallRequests, generateMoistureSensors, generateFacilities, generateWasteBins, generateTrucks, generateAirSensors, generateSOSColumns, MOCK_CONSTRUCTION_SITES, generateLightPoles, MAP_CENTER, generateBuses, generateEcoViolations } from '../constants';
import { ApiService } from './api';

const KEYS = {
    ORGS: 'smartcity_orgs',
    TICKETS: 'smartcity_tickets',
    SENSORS: 'smartcity_sensors',
    BINS: 'smartcity_bins',
    TRUCKS: 'smartcity_trucks',
    FACILITIES: 'smartcity_facilities',
    AIR: 'smartcity_air',
    SOS: 'smartcity_sos',
    CONST: 'smartcity_construction',
    LIGHT: 'smartcity_light',
    TRANSPORT: 'smartcity_transport',
    ECO: 'smartcity_eco'
};

// Helper to get or seed data from API
async function getOrSeedAsync<T>(key: string, seedFn: () => T[], apiFn: () => Promise<T[]>): Promise<T[]> {
    // Check if we have a valid auth token before attempting API call
    const token = localStorage.getItem('authToken');
    if (!token) {
        // If no token, return seed data or empty array
        console.log(`No auth token found, returning empty array for ${key}`);
        return seedFn();
    }
    
    try {
        // Try to get data from API
        const result = await apiFn();
        // Ensure we return an array, even if the API returns something unexpected
        return Array.isArray(result) ? result : seedFn();
    } catch (e) {
        // Check if the error is due to authentication
        if (e instanceof Error && e.message.includes('401')) {
            console.log(`Authentication failed for ${key}, returning empty array`);
            // If authentication fails, remove the invalid token
            localStorage.removeItem('authToken');
            return seedFn();
        }
        
        console.error(`API Error ${key}:`, e);
        // Fallback to seed data if API fails
        return seedFn();
    }
}

async function saveAsync<T>(key: string, data: T[], apiUpdateFn: (item: T) => Promise<T>, apiCreateFn: (item: T) => Promise<T>): Promise<void> {
    // For each item in the data array, update or create via API
    // This is a simplified approach - in a real implementation, you might want to batch updates
    for (const item of data) {
        try {
            // Check if item has an ID to determine if it's an update or create
            if (item && (item as any).id) {
                await apiUpdateFn(item);
            } else {
                await apiCreateFn(item);
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log(`Authentication failed when saving ${key}, skipping save`);
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return; // Stop trying to save
            }
            
            console.error(`API Save Error ${key}:`, e);
            // Continue with other items even if one fails
        }
    }
}

// --- PUBLIC API ---
// This maintains the same interface as before but uses the API backend
export const DB = {
    // Organizations (Auth)
    async getOrgs(): Promise<Organization[]> {
        return getOrSeedAsync<Organization>(
            KEYS.ORGS, 
            () => [], // Don't use mock organizations, get from API only
            () => ApiService.getOrganizations()
        );
    },
    async saveOrg(org: Organization): Promise<void> {
        try {
            // Check if org exists (has an ID that looks like a UUID)
            if (org.id && org.id.length > 10) {
                await ApiService.updateOrganization(org.id, org);
            } else {
                await ApiService.createOrganization(org);
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving organization, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return; // Stop trying to save
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Org Error:', e);
        }
    },
    async deleteOrg(id: string): Promise<void> {
        try {
            await ApiService.deleteOrganization(id);
        } catch (e) {
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Delete Org Error:', e);
        }
    },

    // Call Center Tickets
    async getTickets(): Promise<CallRequest[]> {
        return getOrSeedAsync<CallRequest>(
            KEYS.TICKETS,
            () => [], // Don't use mock tickets, get from API only
            () => ApiService.getCallRequests()
        );
    },
    async addTicket(ticket: CallRequest): Promise<void> {
        try {
            await ApiService.createCallRequest(ticket);
        } catch (e) {
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Add Ticket Error:', e);
        }
    },
    async updateTicket(ticket: CallRequest): Promise<void> {
        try {
            await ApiService.updateCallRequest(ticket.id, ticket);
        } catch (e) {
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Update Ticket Error:', e);
        }
    },

    // Moisture Sensors
    async getSensors(): Promise<MoistureSensor[]> {
        return getOrSeedAsync<MoistureSensor>(
            KEYS.SENSORS,
            () => [], // Don't use mock sensors, get from API only
            () => ApiService.getMoistureSensors()
        );
    },
    async saveSensors(list: MoistureSensor[]): Promise<void> {
        // For each sensor, try to update or create
        for (const sensor of list) {
            try {
                if (sensor.id && sensor.id.length > 10) {
                    await ApiService.updateMoistureSensor(sensor.id, sensor);
                } else {
                    await ApiService.createMoistureSensor(sensor);
                }
            } catch (e) {
                // Only log the error, don't throw - this prevents continuous error requests
                console.error('API Save Sensor Error:', e);
            }
        }
    },

    // Waste Bins - Get from API only, don't use mock data
    async getBins(): Promise<WasteBin[]> {
        return getOrSeedAsync<WasteBin>(
            KEYS.BINS,
            () => [], // Don't use mock bins, get from API only
            () => ApiService.getWasteBins()
        );
    },
    async saveBin(bin: WasteBin): Promise<WasteBin> {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) {
                // If no token, just update local storage
                const bins = JSON.parse(localStorage.getItem('smartcity_bins') || '[]');
                // Find and replace if exists, otherwise add
                const existingIndex = bins.findIndex(b => b.id === bin.id);
                if (existingIndex !== -1) {
                    bins[existingIndex] = bin;
                } else {
                    bins.push(bin);
                }
                localStorage.setItem('smartcity_bins', JSON.stringify(bins));
                return bin; // Return the original bin
            }
            
            // For new bins, we should create them
            // Don't send the ID when creating, let the backend generate its own
            // Also, remove any properties that might cause server errors
            const binForCreation = { ...bin };
            delete binForCreation.id; // Don't send ID for creation
            
            // Get the user's organization ID from session if available
            const orgId = localStorage.getItem('organizationId');
            
            // Clean the bin data to only include fields that the backend expects and convert camelCase to snake_case
            const cleanedBin = {
                location: {
                    lat: parseFloat(binForCreation.location.lat.toString()),
                    lng: parseFloat(binForCreation.location.lng.toString()),
                },
                address: binForCreation.address,
                toza_hudud: binForCreation.tozaHudud,
                camera_url: binForCreation.cameraUrl,
                google_maps_url: binForCreation.googleMapsUrl,
                fill_level: Number(binForCreation.fillLevel),
                fill_rate: Number(binForCreation.fillRate),
                last_analysis: binForCreation.lastAnalysis,
                image_url: binForCreation.imageUrl,
                image_source: binForCreation.imageSource,
                is_full: Boolean(binForCreation.isFull),
                device_health: {
                    battery_level: Number(binForCreation.deviceHealth.batteryLevel),
                    signal_strength: Number(binForCreation.deviceHealth.signalStrength),
                    last_ping: binForCreation.deviceHealth.lastPing,
                    firmware_version: binForCreation.deviceHealth.firmwareVersion,
                    is_online: Boolean(binForCreation.deviceHealth.isOnline),
                },
                organization: orgId || undefined,
            };
            
            try {
                const createdBin = await ApiService.createWasteBin(cleanedBin as Partial<WasteBin> as WasteBin);
                // Update local storage with the response from the server (which has the backend-generated ID)
                const bins = JSON.parse(localStorage.getItem('smartcity_bins') || '[]');
                const existingIndex = bins.findIndex(b => b.id === bin.id);
                if (existingIndex !== -1) {
                    bins[existingIndex] = createdBin;
                } else {
                    bins.push(createdBin);
                }
                localStorage.setItem('smartcity_bins', JSON.stringify(bins));
                return createdBin; // Return the created bin with new ID
            } catch (createError) {
                console.error('Failed to create waste bin:', createError);
                throw createError; // Re-throw to be caught by outer catch
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving bin, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return bin; // Return the original bin
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Bin Error:', e);
            return bin; // Return the original bin
        }
    },

    // Trucks - Get from API only, don't use mock data
    async getTrucks(): Promise<Truck[]> {
        return getOrSeedAsync<Truck>(
            KEYS.TRUCKS,
            () => [], // Don't use mock trucks, get from API only
            () => ApiService.getTrucks()
        );
    },
    async saveTruck(truck: Truck): Promise<Truck> {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) {
                // If no token, just update local storage
                const trucks = JSON.parse(localStorage.getItem('smartcity_trucks') || '[]');
                // Find and replace if exists, otherwise add
                const existingIndex = trucks.findIndex(t => t.id === truck.id);
                if (existingIndex !== -1) {
                    trucks[existingIndex] = truck;
                } else {
                    trucks.push(truck);
                }
                localStorage.setItem('smartcity_trucks', JSON.stringify(trucks));
                return truck;
            }
            
            // For new trucks, we should create them
            // Don't send the ID when creating, let the backend generate its own
            // Also, remove any properties that might cause server errors
            const truckForCreation = { ...truck };
            delete truckForCreation.id; // Don't send ID for creation
            
            // Get the user's organization ID from session if available
            const orgId = localStorage.getItem('organizationId');
            
            // Clean the truck data to only include fields that the backend expects and convert camelCase to snake_case
            const cleanedTruck = {
                driver_name: truckForCreation.driverName,
                plate_number: truckForCreation.plateNumber,
                phone: truckForCreation.phone,
                toza_hudud: truckForCreation.tozaHudud,
                location: {
                    lat: parseFloat(truckForCreation.location.lat.toString()),
                    lng: parseFloat(truckForCreation.location.lng.toString()),
                },
                status: truckForCreation.status,
                fuel_level: Number(truckForCreation.fuelLevel),
                login: truckForCreation.login,
                password: truckForCreation.password,
                organization: orgId || undefined,
            };
            
            try {
                const createdTruck = await ApiService.createTruck(cleanedTruck as Partial<Truck> as Truck);
                // Update local storage with the response from the server (which has the backend-generated ID)
                const trucks = JSON.parse(localStorage.getItem('smartcity_trucks') || '[]');
                const existingIndex = trucks.findIndex(t => t.id === truck.id);
                if (existingIndex !== -1) {
                    trucks[existingIndex] = createdTruck;
                } else {
                    trucks.push(createdTruck);
                }
                localStorage.setItem('smartcity_trucks', JSON.stringify(trucks));
                return createdTruck;
            } catch (createError) {
                console.error('Failed to create truck:', createError);
                throw createError; // Re-throw to be caught by outer catch
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving truck, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return truck;
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Truck Error:', e);
            return truck;
        }
    },

    // Facilities
    async getFacilities(): Promise<Facility[]> {
        return getOrSeedAsync<Facility>(
            KEYS.FACILITIES,
            () => [], // Don't use mock facilities, get from API only
            () => ApiService.getFacilities()
        );
    },
    async saveFacility(facility: Facility): Promise<void> {
        try {
            const facilityForCreation = { ...facility };
            
            // Check if facility exists (has an ID)
            if (facilityForCreation.id) {
                // For update, we can pass the facility as is
                await ApiService.updateFacility(facilityForCreation.id, facilityForCreation);
            } else {
                // For create, we need to convert camelCase to snake_case and handle organization
                const orgId = localStorage.getItem('organizationId');
                
                const cleanedFacility = {
                    name: facilityForCreation.name,
                    type: facilityForCreation.type,
                    mfy: facilityForCreation.mfy,
                    overall_status: facilityForCreation.overallStatus,
                    energy_usage: facilityForCreation.energyUsage,
                    efficiency_score: facilityForCreation.efficiencyScore,
                    manager_name: facilityForCreation.managerName,
                    last_maintenance: facilityForCreation.lastMaintenance,
                    history: facilityForCreation.history,
                    boilers: facilityForCreation.boilers,
                    organization: orgId || undefined,
                };
                
                await ApiService.createFacility(cleanedFacility as Partial<Facility> as Facility);
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving facility, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return; // Stop trying to save
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Facility Error:', e);
        }
    },

    // Air Sensors
    async getAirSensors(): Promise<AirSensor[]> {
        return getOrSeedAsync<AirSensor>(
            KEYS.AIR,
            () => [], // Don't use mock air sensors, get from API only
            () => ApiService.getAirSensors()
        );
    },
    async saveAirSensor(sensor: AirSensor): Promise<void> {
        try {
            const sensorForCreation = { ...sensor };
            
            // Check if sensor exists (has an ID)
            if (sensorForCreation.id) {
                // For update, we can pass the sensor as is
                await ApiService.updateAirSensor(sensorForCreation.id, sensorForCreation);
            } else {
                // For create, we need to convert camelCase to snake_case and handle organization
                const orgId = localStorage.getItem('organizationId');
                
                const cleanedSensor = {
                    name: sensorForCreation.name,
                    mfy: sensorForCreation.mfy,
                    location: sensorForCreation.location,
                    aqi: sensorForCreation.aqi,
                    pm25: sensorForCreation.pm25,
                    co2: sensorForCreation.co2,
                    status: sensorForCreation.status,
                    organization: orgId || undefined,
                };
                
                await ApiService.createAirSensor(cleanedSensor as Partial<AirSensor> as AirSensor);
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving air sensor, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return; // Stop trying to save
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Air Sensor Error:', e);
        }
    },

    // SOS Columns
    async getSOS(): Promise<SOSColumn[]> {
        return getOrSeedAsync<SOSColumn>(
            KEYS.SOS,
            () => [], // Don't use mock SOS columns, get from API only
            () => ApiService.getSosColumns()
        );
    },
    async saveSOS(list: SOSColumn[]): Promise<void> {
        for (const column of list) {
            try {
                const columnForCreation = { ...column };
                
                if (columnForCreation.id && columnForCreation.id.length > 10) {
                    // For update, we can pass the column as is
                    await ApiService.updateSosColumn(columnForCreation.id, columnForCreation);
                } else {
                    // For create, we need to convert camelCase to snake_case and handle organization
                    const orgId = localStorage.getItem('organizationId');
                    
                    const cleanedColumn = {
                        name: columnForCreation.name,
                        location: columnForCreation.location,
                        mfy: columnForCreation.mfy,
                        status: columnForCreation.status,
                        camera_url: columnForCreation.cameraUrl,
                        last_test: columnForCreation.lastTest,
                        device_health: columnForCreation.deviceHealth,
                        organization: orgId || undefined,
                    };
                    
                    await ApiService.createSosColumn(cleanedColumn as Partial<SOSColumn> as SOSColumn);
                }
            } catch (e) {
                // Only log the error, don't throw - this prevents continuous error requests
                console.error('API Save SOS Error:', e);
            }
        }
    },

    // Construction
    async getConstruction(): Promise<ConstructionSite[]> {
        return getOrSeedAsync<ConstructionSite>(
            KEYS.CONST,
            () => [], // Don't use mock construction sites, get from API only
            () => ApiService.getConstructionSites()
        );
    },
    async saveConstruction(list: ConstructionSite[]): Promise<void> {
        for (const site of list) {
            try {
                const siteForCreation = { ...site };
                
                if (siteForCreation.id && siteForCreation.id.length > 10) {
                    // For update, we can pass the site as is
                    await ApiService.updateConstructionSite(siteForCreation.id, siteForCreation);
                } else {
                    // For create, we need to convert camelCase to snake_case and handle organization
                    const orgId = localStorage.getItem('organizationId');
                    
                    const cleanedSite = {
                        name: siteForCreation.name,
                        address: siteForCreation.address,
                        contractor_name: siteForCreation.contractorName,
                        camera_url: siteForCreation.cameraUrl,
                        start_date: siteForCreation.startDate,
                        status: siteForCreation.status,
                        overall_progress: siteForCreation.overallProgress,
                        current_ai_stage: siteForCreation.currentAiStage,
                        ai_confidence: siteForCreation.aiConfidence,
                        detected_objects: siteForCreation.detectedObjects,
                        missions: siteForCreation.missions,
                        history: siteForCreation.history,
                        organization: orgId || undefined,
                    };
                    
                    await ApiService.createConstructionSite(cleanedSite as Partial<ConstructionSite> as ConstructionSite);
                }
            } catch (e) {
                // Only log the error, don't throw - this prevents continuous error requests
                console.error('API Save Construction Error:', e);
            }
        }
    },

    // Light Poles
    async getLights(): Promise<LightPole[]> {
        return getOrSeedAsync<LightPole>(
            KEYS.LIGHT,
            () => [], // Don't use mock light poles, get from API only
            () => ApiService.getLightPoles()
        );
    },
    async saveLight(light: LightPole): Promise<void> {
        try {
            const lightForCreation = { ...light };
            
            // Check if light exists (has an ID)
            if (lightForCreation.id) {
                // For update, we can pass the light as is
                await ApiService.updateLightPole(lightForCreation.id, lightForCreation);
            } else {
                // For create, we need to convert camelCase to snake_case and handle organization
                const orgId = localStorage.getItem('organizationId');
                
                const cleanedLight = {
                    location: lightForCreation.location,
                    address: lightForCreation.address,
                    camera_url: lightForCreation.cameraUrl,
                    status: lightForCreation.status,
                    luminance: lightForCreation.luminance,
                    last_check: lightForCreation.lastCheck,
                    rois: lightForCreation.rois,
                    organization: orgId || undefined,
                };
                
                await ApiService.createLightPole(cleanedLight as Partial<LightPole> as LightPole);
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving light pole, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return; // Stop trying to save
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Light Error:', e);
        }
    },

    // Transport (Buses)
    async getTransport(): Promise<Bus[]> {
        return getOrSeedAsync<Bus>(
            KEYS.TRANSPORT,
            () => [], // Don't use mock buses, get from API only
            () => ApiService.getBuses()
        );
    },
    async saveTransport(bus: Bus): Promise<void> {
        try {
            const busForCreation = { ...bus };
            
            // Check if bus exists (has an ID)
            if (busForCreation.id) {
                // For update, we can pass the bus as is
                await ApiService.updateBus(busForCreation.id, busForCreation);
            } else {
                // For create, we need to convert camelCase to snake_case and handle organization
                const orgId = localStorage.getItem('organizationId');
                
                const cleanedBus = {
                    route_number: busForCreation.routeNumber,
                    plate_number: busForCreation.plateNumber,
                    driver_name: busForCreation.driverName,
                    location: busForCreation.location,
                    bearing: busForCreation.bearing,
                    speed: busForCreation.speed,
                    rpm: busForCreation.rpm,
                    passengers: busForCreation.passengers,
                    status: busForCreation.status,
                    fuel_level: busForCreation.fuelLevel,
                    engine_temp: busForCreation.engineTemp,
                    door_status: busForCreation.doorStatus,
                    cabin_temp: busForCreation.cabinTemp,
                    driver_heart_rate: busForCreation.driverHeartRate,
                    driver_fatigue_level: busForCreation.driverFatigueLevel,
                    next_stop: busForCreation.nextStop,
                    cctv_urls: busForCreation.cctvUrls,
                    organization: orgId || undefined,
                };
                
                await ApiService.createBus(cleanedBus as Partial<Bus> as Bus);
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving bus, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return; // Stop trying to save
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Transport Error:', e);
        }
    },

    // Eco Control
    async getEco(): Promise<EcoViolation[]> {
        return getOrSeedAsync<EcoViolation>(
            KEYS.ECO,
            () => [], // Don't use mock eco violations, get from API only
            () => ApiService.getEcoViolations()
        );
    },
    async saveEco(violation: EcoViolation): Promise<void> {
        try {
            const violationForCreation = { ...violation };
            
            // Check if violation exists (has an ID)
            if (violationForCreation.id) {
                // For update, we can pass the violation as is
                await ApiService.updateEcoViolation(violationForCreation.id, violationForCreation);
            } else {
                // For create, we need to convert camelCase to snake_case and handle organization
                const orgId = localStorage.getItem('organizationId');
                
                const cleanedViolation = {
                    location_name: violationForCreation.locationName,
                    mfy: violationForCreation.mfy,
                    timestamp: violationForCreation.timestamp,
                    image_url: violationForCreation.imageUrl,
                    confidence: violationForCreation.confidence,
                    offender_name: violationForCreation.offender?.name,
                    face_id: violationForCreation.offender?.faceId,
                    face_image_url: violationForCreation.offender?.faceImageUrl,
                    match_score: violationForCreation.offender?.matchScore,
                    estimated_age: violationForCreation.offender?.estimatedAge,
                    gender: violationForCreation.offender?.gender,
                    organization: orgId || undefined,
                };
                
                await ApiService.createEcoViolation(cleanedViolation as Partial<EcoViolation> as EcoViolation);
            }
        } catch (e) {
            // Check if the error is due to authentication
            if (e instanceof Error && e.message.includes('401')) {
                console.log('Authentication failed when saving eco violation, skipping save');
                // If authentication fails, remove the invalid token
                localStorage.removeItem('authToken');
                return; // Stop trying to save
            }
            
            // Only log the error, don't throw - this prevents continuous error requests
            console.error('API Save Eco Error:', e);
        }
    },

    // System Reset - Clear API data (if supported) or just refresh
    async resetSystem(): Promise<void> {
        // In a real implementation, this would call an API endpoint to reset data
        // For now, we'll just reload the page
        window.location.reload();
    }
};