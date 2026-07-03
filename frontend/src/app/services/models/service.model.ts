export type ServiceCategory = 'wash' | 'oil_change' | 'maintenance' | 'inflation' | 'inspection';
export type BookingStatus   = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';

export interface Service { _id:string; name:string; category:ServiceCategory; subtype:string; description?:string; price:number; duration:number; parkingId:any; companyId:string; isActive:boolean; maxSimultaneous:number; availableFrom:string; availableTo:string; avgRating?:number; totalReviews?:number; }
export interface ServiceBooking { _id:string; clientId:any; serviceId:any; parkingBookingId:string; parkingId:any; assignedEmployeeId?:any; scheduledAt:string; priceSnapshot:number; durationSnapshot:number; status:BookingStatus; clientNotes?:string; employeeNotes?:string; startedAt?:string; completedAt?:string; cancellationReason?:string; reviewSubmitted:boolean; }
export interface ServiceReview  { _id:string; clientId:any; serviceId:string; bookingId:string; rating:number; comment?:string; createdAt:string; }
export interface CreateServiceDto { name:string; category:ServiceCategory; subtype:string; description?:string; price:number; duration:number; parkingId:string; maxSimultaneous?:number; availableFrom?:string; availableTo?:string; }
export interface CreateServiceBookingDto { serviceId:string; parkingBookingId:string; parkingId:string; scheduledAt:string; clientNotes?:string; }
export interface UpdateBookingStatusDto  { status:BookingStatus; employeeNotes?:string; cancellationReason?:string; }

export const CATEGORY_LABELS: Record<ServiceCategory,string> = { wash:'Lavage', oil_change:'Vidange', maintenance:'Entretien', inflation:'Gonflage', inspection:'Contrôle' };
export const CATEGORY_ICONS:  Record<ServiceCategory,string> = { wash:'🚿', oil_change:'🛢️', maintenance:'🔧', inflation:'🔵', inspection:'🔍' };
export const SUBTYPE_LABELS:  Record<string,string>          = { simple:'Simple', complete:'Complet', premium:'Premium', standard:'Standard', synthetic:'Semi-synthétique', full_synthetic:'Full synthétique', brakes:'Freins', filters:'Filtres', tires:'Pneus', full_check:'Vérif. complète', check_only:'Vérification', adjust:'Ajustement', quick_check:'Rapide', full_inspection:'Complète' };
export const STATUS_LABELS:   Record<BookingStatus,string>   = { pending:'En attente', confirmed:'Confirmé', in_progress:'En cours', completed:'Terminé', cancelled:'Annulé', no_show:'Absent' };
