import { Injectable }             from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable }             from 'rxjs';
import { map }                    from 'rxjs/operators';
import { Service, ServiceBooking, ServiceReview, CreateServiceDto, CreateServiceBookingDto, UpdateBookingStatusDto, BookingStatus } from './models/service.model';

interface R<T> { success:boolean; data:T; message?:string; pagination?:any; }

@Injectable({ providedIn: 'root' })
export class ServiceApiService {
  private readonly API = 'http://localhost:5000/api';
  constructor(private http: HttpClient) {}

  getServices(parkingId?:string, category?:string): Observable<Service[]> {
    let p = new HttpParams();
    if (parkingId) p = p.set('parkingId', parkingId);
    if (category)  p = p.set('category',  category);
    return this.http.get<R<Service[]>>(`${this.API}/services`, { params:p }).pipe(map(r => r.data));
  }
  getServiceById(id:string): Observable<any> { return this.http.get<R<any>>(`${this.API}/services/${id}`).pipe(map(r => r.data)); }
  createService(dto:CreateServiceDto): Observable<Service> { return this.http.post<R<Service>>(`${this.API}/services`, dto).pipe(map(r => r.data)); }
  updateService(id:string, dto:Partial<CreateServiceDto>): Observable<Service> { return this.http.put<R<Service>>(`${this.API}/services/${id}`, dto).pipe(map(r => r.data)); }
  deleteService(id:string): Observable<void> { return this.http.delete<R<void>>(`${this.API}/services/${id}`).pipe(map(() => undefined)); }

  createServiceBooking(dto:CreateServiceBookingDto): Observable<ServiceBooking> { return this.http.post<R<ServiceBooking>>(`${this.API}/service-bookings`, dto).pipe(map(r => r.data)); }
  getMyServiceBookings(status?:BookingStatus, page=1, limit=10): Observable<{data:ServiceBooking[];pagination:any}> {
    let p = new HttpParams().set('page',page).set('limit',limit);
    if (status) p = p.set('status', status);
    return this.http.get<R<ServiceBooking[]>>(`${this.API}/service-bookings/me`, {params:p}).pipe(map(r => ({data:r.data, pagination:r.pagination})));
  }
  getParkingServiceBookings(parkingId:string, status?:BookingStatus, date?:string): Observable<ServiceBooking[]> {
    let p = new HttpParams();
    if (status) p = p.set('status', status);
    if (date)   p = p.set('date',   date);
    return this.http.get<R<ServiceBooking[]>>(`${this.API}/service-bookings/parking/${parkingId}`, {params:p}).pipe(map(r => r.data));
  }
  updateBookingStatus(id:string, dto:UpdateBookingStatusDto): Observable<ServiceBooking> { return this.http.put<R<ServiceBooking>>(`${this.API}/service-bookings/${id}/status`, dto).pipe(map(r => r.data)); }
  cancelMyBooking(id:string, reason?:string): Observable<void> { return this.http.delete<R<void>>(`${this.API}/service-bookings/${id}`, {body:{reason}}).pipe(map(() => undefined)); }
  submitReview(bookingId:string, rating:number, comment?:string): Observable<ServiceReview> { return this.http.post<R<ServiceReview>>(`${this.API}/service-bookings/${bookingId}/review`, {rating,comment}).pipe(map(r => r.data)); }
}
