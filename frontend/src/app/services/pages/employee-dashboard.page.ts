import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule }                  from '@angular/common';
import { FormsModule }                   from '@angular/forms';
import { interval, Subject, switchMap, takeUntil } from 'rxjs';
import { ServiceApiService } from '../service-api.service';
import { AuthService }       from '../../core/interceptors/auth.service';
import { ServiceBooking, BookingStatus, CATEGORY_ICONS, CATEGORY_LABELS, STATUS_LABELS } from '../models/service.model';

@Component({
  selector: 'app-employee-dashboard-page', standalone: true, imports: [CommonModule, FormsModule],
  template: `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem">
      <h1 style="font-size:1.5rem;margin:0">Tableau de bord – Services</h1>
      <div style="display:flex;gap:.75rem;align-items:center">
        <input type="date" [(ngModel)]="date" (change)="charger()" style="padding:.4rem .75rem;border:1.5px solid #e2e8f0;border-radius:8px;font-size:.85rem" />
        <select [(ngModel)]="statut" (change)="charger()" style="padding:.4rem .75rem;border:1.5px solid #e2e8f0;border-radius:8px;font-size:.85rem">
          <option value="">Tous</option>
          <option *ngFor="let s of allStatuts" [value]="s">{{ stLabel(s) }}</option>
        </select>
        <span style="font-size:.75rem;color:#16a34a;background:#dcfce7;padding:.2rem .6rem;border-radius:999px">🔄 Auto 30s</span>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem">
      <div *ngFor="let k of kpis" style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:1rem;text-align:center">
        <span style="display:block;font-size:2rem;font-weight:800" [style.color]="k.c">{{ k.v }}</span>
        <span style="font-size:.78rem;color:#475569">{{ k.l }}</span>
      </div>
    </div>

    <div *ngIf="loading" class="spinner"></div>

    <div *ngIf="!loading" style="display:flex;flex-direction:column;gap:.75rem">
      <div *ngIf="list.length===0" class="empty-state"><p>📋 Aucune réservation pour ce jour</p></div>
      <div *ngFor="let r of list" class="rc" [attr.data-s]="r.status">
        <div style="min-width:60px;text-align:center">
          <span style="display:block;font-size:1.4rem;font-weight:800">{{ r.scheduledAt | date:'HH:mm' }}</span>
          <span style="font-size:.72rem;color:#475569">{{ r.durationSnapshot }}min</span>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;gap:.25rem">
          <div style="display:flex;align-items:center;gap:.4rem">{{ catIcon(r) }} <strong>{{ svcNom(r) }}</strong> <span style="font-size:.75rem;background:#f1f5f9;padding:.1rem .4rem;border-radius:4px;color:#475569">{{ catLabel(r) }}</span></div>
          <div style="font-size:.85rem;color:#475569">👤 <strong>{{ clientNom(r) }}</strong><span *ngIf="plaque(r)" style="font-family:monospace;background:#1e293b;color:#fff;padding:.1rem .4rem;border-radius:4px;font-size:.78rem;margin-left:.4rem">{{ plaque(r) }}</span></div>
          <div *ngIf="r.clientNotes" style="font-size:.78rem;color:#475569;font-style:italic">💬 "{{ r.clientNotes }}"</div>
        </div>
        <div><span class="badge {{ r.status }}">{{ stLabel(r.status) }}</span></div>
        <div style="display:flex;flex-direction:column;gap:.4rem;min-width:140px">
          <ng-container *ngIf="r.status==='pending'">
            <button class="btn btn-sm" style="background:#0891b2;color:#fff" (click)="changer(r,'confirmed')">Confirmer</button>
            <button class="btn btn-sm btn-danger" (click)="changer(r,'cancelled')">Refuser</button>
          </ng-container>
          <ng-container *ngIf="r.status==='confirmed'">
            <button class="btn btn-sm btn-primary" (click)="changer(r,'in_progress')">▶ Démarrer</button>
            <button class="btn btn-sm btn-warning" (click)="changer(r,'no_show')">Absent</button>
          </ng-container>
          <ng-container *ngIf="r.status==='in_progress'">
            <button class="btn btn-sm btn-success" (click)="changer(r,'completed')">✓ Terminer</button>
            <input type="text" [(ngModel)]="notesEmp[r._id]" placeholder="Note..." style="padding:.35rem .6rem;border:1px solid #e2e8f0;border-radius:6px;font-size:.78rem" />
          </ng-container>
          <span *ngIf="r.status==='completed'" style="font-size:.82rem;color:#16a34a;font-weight:700">✅ {{ r.completedAt | date:'HH:mm' }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .rc { background:#fff;border:2px solid #e2e8f0;border-radius:12px;padding:1rem;display:flex;gap:1rem;align-items:flex-start }
    .rc[data-s="in_progress"] { border-color:#2563eb;background:#eff6ff }
    .rc[data-s="confirmed"]   { border-color:#0891b2 }
    .rc[data-s="completed"]   { border-color:#16a34a;background:#f0fdf4 }
    .rc[data-s="cancelled"], .rc[data-s="no_show"] { opacity:.55 }
    .badge { display:inline-block;padding:.2rem .6rem;border-radius:999px;font-size:.75rem;font-weight:600 }
    .pending{background:#fef3c7;color:#92400e} .confirmed{background:#e0f2fe;color:#075985} .in_progress{background:#dbeafe;color:#1e40af} .completed{background:#dcfce7;color:#14532d} .cancelled{background:#fee2e2;color:#7f1d1d} .no_show{background:#f1f5f9;color:#475569}
    .btn { display:inline-flex;align-items:center;padding:.4rem .9rem;border:none;border-radius:8px;font-size:.82rem;font-weight:600;cursor:pointer }
    .btn-sm{padding:.3rem .7rem;font-size:.8rem} .btn-primary{background:#2563eb;color:#fff} .btn-success{background:#16a34a;color:#fff} .btn-danger{background:#dc2626;color:#fff} .btn-warning{background:#d97706;color:#fff}
    .spinner { width:36px;height:36px;border:3px solid #e2e8f0;border-top-color:#2563eb;border-radius:50%;animation:spin .7s linear infinite;margin:2rem auto }
    @keyframes spin { to{transform:rotate(360deg)} }
    .empty-state { text-align:center;padding:3rem;color:#94a3b8 }
  `],
})
export class EmployeeDashboardPage implements OnInit, OnDestroy {
  list:ServiceBooking[]=[]; loading=false;
  date=new Date().toISOString().split('T')[0]; statut:BookingStatus|''='';
  notesEmp:Record<string,string>={};
  readonly allStatuts:BookingStatus[]=['pending','confirmed','in_progress','completed','cancelled','no_show'];
  private d$=new Subject<void>();
  get kpis(){ return [{l:'En attente',v:this.nb('pending'),c:'#d97706'},{l:'Confirmés',v:this.nb('confirmed'),c:'#0891b2'},{l:'En cours',v:this.nb('in_progress'),c:'#2563eb'},{l:'Terminés',v:this.nb('completed'),c:'#16a34a'}]; }
  constructor(private api:ServiceApiService, private auth:AuthService){}
  ngOnInit(){ this.charger(); interval(30000).pipe(takeUntil(this.d$),switchMap(()=>this.api.getParkingServiceBookings(this.auth.getParkingId(),this.statut||undefined,this.date))).subscribe(r=>{this.list=r;}); }
  ngOnDestroy(){ this.d$.next(); this.d$.complete(); }
  charger(){ const pid=this.auth.getParkingId(); if(!pid)return; this.loading=true; this.api.getParkingServiceBookings(pid,this.statut||undefined,this.date).subscribe({next:r=>{this.list=r;this.loading=false;},error:()=>{this.loading=false;}}); }
  changer(r:ServiceBooking, s:BookingStatus){ this.api.updateBookingStatus(r._id,{status:s,employeeNotes:this.notesEmp[r._id]}).subscribe({next:u=>{const i=this.list.findIndex(x=>x._id===r._id);if(i>=0)this.list[i]=u;},error:e=>alert(e.error?.message)}); }
  nb(s:BookingStatus){ return this.list.filter(r=>r.status===s).length; }
  catIcon(r:ServiceBooking){ const c=(r.serviceId as any)?.category; return CATEGORY_ICONS[c as keyof typeof CATEGORY_ICONS]||'🛠️'; }
  catLabel(r:ServiceBooking){ const c=(r.serviceId as any)?.category; return CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS]||''; }
  svcNom(r:ServiceBooking){ return (r.serviceId as any)?.name||'—'; }
  clientNom(r:ServiceBooking){ return (r.clientId as any)?.name||'—'; }
  plaque(r:ServiceBooking){ return (r.clientId as any)?.vehiclePlate||''; }
  stLabel(s:BookingStatus){ return STATUS_LABELS[s]||s; }
}
