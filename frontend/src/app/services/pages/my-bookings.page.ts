import { Component, OnInit } from '@angular/core';
import { CommonModule }      from '@angular/common';
import { FormsModule }       from '@angular/forms';
import { ServiceApiService } from '../service-api.service';
import { ServiceBooking, BookingStatus, CATEGORY_ICONS, CATEGORY_LABELS, STATUS_LABELS } from '../models/service.model';

@Component({
  selector: 'app-my-bookings-page', standalone: true, imports: [CommonModule, FormsModule],
  template: `
    <div style="margin-bottom:1.5rem"><h1 style="font-size:1.5rem">Mes réservations de services</h1></div>
    <div class="onglets">
      <button *ngFor="let t of tabs" class="ob" [class.actif]="statut===t.val" (click)="filtrer(t.val)">
        {{ t.label }} <span *ngIf="compter(t.val)>0" class="oc">{{ compter(t.val) }}</span>
      </button>
    </div>
    <div *ngIf="loading" class="spinner"></div>
    <div *ngIf="!loading" style="display:flex;flex-direction:column;gap:.75rem">
      <div *ngIf="list.length===0" class="empty-state"><p>😕 Aucune réservation</p></div>
      <div *ngFor="let r of list" class="rc">
        <div class="ri">{{ catIcon(r) }}</div>
        <div style="flex:1;display:flex;flex-direction:column;gap:.2rem">
          <strong>{{ svcNom(r) }}</strong>
          <span class="rs">{{ catLabel(r) }}</span>
          <span class="rs">📍 {{ pkNom(r) }}</span>
          <span class="rs">📅 {{ r.scheduledAt | date:'dd/MM/yyyy à HH:mm' }}</span>
          <span class="rs">💰 {{ r.priceSnapshot | currency:'EUR':'symbol':'1.2-2' }}</span>
          <span *ngIf="r.clientNotes" class="rs">💬 "{{ r.clientNotes }}"</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:.5rem;align-items:flex-end;min-width:160px">
          <span class="badge {{ r.status }}">{{ stLabel(r.status) }}</span>
          <button *ngIf="peutAnnuler(r)" class="btn btn-sm btn-danger" (click)="annuler(r)">Annuler</button>
          <div *ngIf="r.status==='completed' && !r.reviewSubmitted" style="width:100%">
            <p style="font-size:.8rem;font-weight:600;margin:0 0 .3rem">⭐ Votre note :</p>
            <div style="display:flex;gap:4px;margin-bottom:.5rem">
              <button *ngFor="let i of [1,2,3,4,5]" class="eb" [class.actif]="notes[r._id]>=i" (click)="setNote(r._id,i)">★</button>
            </div>
            <textarea [(ngModel)]="coms[r._id]" placeholder="Commentaire..." rows="2" style="width:100%;border:1.5px solid #e2e8f0;border-radius:6px;padding:.4rem .6rem;font-size:.82rem;resize:vertical;margin-bottom:.5rem;display:block"></textarea>
            <button class="btn btn-sm btn-primary" [disabled]="!notes[r._id]" (click)="envoyer(r)">Envoyer</button>
          </div>
          <span *ngIf="r.status==='completed' && r.reviewSubmitted" style="font-size:.8rem;color:#16a34a">✅ Avis envoyé</span>
        </div>
      </div>
    </div>
    <div *ngIf="pages>1" style="display:flex;justify-content:center;align-items:center;gap:1rem;margin-top:1.5rem">
      <button class="btn btn-outline btn-sm" [disabled]="page===1" (click)="changerPage(page-1)">← Précédent</button>
      <span>Page {{ page }} / {{ pages }}</span>
      <button class="btn btn-outline btn-sm" [disabled]="page===pages" (click)="changerPage(page+1)">Suivant →</button>
    </div>
  `,
  styles: [`
    .onglets { display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1.5rem }
    .ob { padding:.4rem .9rem;border:1.5px solid #e2e8f0;border-radius:999px;background:#fff;font-size:.82rem;font-weight:600;cursor:pointer;color:#475569;display:flex;align-items:center;gap:.4rem }
    .ob.actif { background:#2563eb;border-color:#2563eb;color:#fff }
    .oc { background:rgba(0,0,0,.15);border-radius:999px;padding:.05rem .4rem;font-size:.72rem }
    .rc { background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:1rem 1.25rem;display:flex;gap:1rem;align-items:flex-start }
    .ri { font-size:2rem;min-width:40px }
    .rs { font-size:.78rem;color:#475569 }
    .badge { display:inline-block;padding:.2rem .6rem;border-radius:999px;font-size:.75rem;font-weight:600 }
    .pending{background:#fef3c7;color:#92400e} .confirmed{background:#e0f2fe;color:#075985} .in_progress{background:#dbeafe;color:#1e40af} .completed{background:#dcfce7;color:#14532d} .cancelled{background:#fee2e2;color:#7f1d1d} .no_show{background:#f1f5f9;color:#475569}
    .btn { display:inline-flex;align-items:center;padding:.4rem .9rem;border:none;border-radius:8px;font-size:.82rem;font-weight:600;cursor:pointer }
    .btn-sm{padding:.3rem .7rem;font-size:.8rem} .btn-primary{background:#2563eb;color:#fff} .btn-danger{background:#dc2626;color:#fff} .btn-outline{background:transparent;border:1.5px solid #2563eb;color:#2563eb}
    .eb { background:none;border:none;font-size:1.4rem;cursor:pointer;color:#e2e8f0 }
    .eb.actif { color:#f59e0b }
    .spinner { width:36px;height:36px;border:3px solid #e2e8f0;border-top-color:#2563eb;border-radius:50%;animation:spin .7s linear infinite;margin:2rem auto }
    @keyframes spin { to{transform:rotate(360deg)} }
    .empty-state { text-align:center;padding:3rem;color:#94a3b8 }
  `],
})
export class MyBookingsPage implements OnInit {
  list:ServiceBooking[]=[]; all:ServiceBooking[]=[]; loading=false;
  statut:BookingStatus|''=''; page=1; pages=1;
  notes:Record<string,number>={}; coms:Record<string,string>={};
  readonly tabs=[
    {val:'' as BookingStatus|'', label:'Tous'},
    {val:'pending' as BookingStatus, label:'En attente'},
    {val:'confirmed' as BookingStatus, label:'Confirmés'},
    {val:'in_progress' as BookingStatus, label:'En cours'},
    {val:'completed' as BookingStatus, label:'Terminés'},
    {val:'cancelled' as BookingStatus, label:'Annulés'},
  ];
  constructor(private api:ServiceApiService){}
  ngOnInit(){ this.api.getMyServiceBookings().subscribe({next:r=>{this.all=r.data;}}); this.charger(); }
  charger(){ this.loading=true; this.api.getMyServiceBookings(this.statut||undefined,this.page).subscribe({next:r=>{this.list=r.data;this.pages=r.pagination?.pages||1;this.loading=false;},error:()=>{this.loading=false;}}); }
  filtrer(s:BookingStatus|''){ this.statut=s; this.page=1; this.charger(); }
  changerPage(p:number){ this.page=p; this.charger(); }
  compter(s:BookingStatus|''){ if(!s)return 0; return this.all.filter(r=>r.status===s).length; }
  peutAnnuler(r:ServiceBooking){ return ['pending','confirmed'].includes(r.status); }
  annuler(r:ServiceBooking){ if(!confirm('Annuler ?'))return; this.api.cancelMyBooking(r._id).subscribe({next:()=>{r.status='cancelled';},error:e=>alert(e.error?.message)}); }
  setNote(id:string,n:number){ this.notes[id]=n; }
  envoyer(r:ServiceBooking){ const n=this.notes[r._id]; if(!n)return; this.api.submitReview(r._id,n,this.coms[r._id]).subscribe({next:()=>{r.reviewSubmitted=true;delete this.notes[r._id];delete this.coms[r._id];},error:e=>alert(e.error?.message)}); }
  catIcon(r:ServiceBooking){ const c=(r.serviceId as any)?.category; return CATEGORY_ICONS[c as keyof typeof CATEGORY_ICONS]||'🛠️'; }
  catLabel(r:ServiceBooking){ const c=(r.serviceId as any)?.category; return CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS]||''; }
  svcNom(r:ServiceBooking){ return (r.serviceId as any)?.name||'—'; }
  pkNom(r:ServiceBooking){ return (r.parkingId as any)?.name||'—'; }
  stLabel(s:BookingStatus){ return STATUS_LABELS[s]||s; }
}
