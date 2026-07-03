import { Component, OnInit } from '@angular/core';
import { CommonModule }      from '@angular/common';
import { FormsModule }       from '@angular/forms';
import { RouterLink }        from '@angular/router';
import { forkJoin }          from 'rxjs';
import { ServiceApiService } from '../service-api.service';
import { AuthService }       from '../../core/interceptors/auth.service';
import { Service, ServiceCategory, CATEGORY_LABELS, CATEGORY_ICONS, SUBTYPE_LABELS, CreateServiceBookingDto } from '../models/service.model';

@Component({
  selector: 'app-service-list-page', standalone: true, imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div style="margin-bottom:1.5rem">
      <h1 style="font-size:1.6rem;margin-bottom:.25rem">Services disponibles</h1>
      <p style="color:#475569;margin:0">Réservez un service en même temps que votre place</p>
    </div>

    <div *ngIf="ok" class="alert alert-success">✅ {{ ok }}</div>
    <div *ngIf="err" class="alert alert-danger">⚠️ {{ err }}</div>

    <div class="filtres">
      <button class="fb" [class.actif]="!cat" (click)="filtrer('')">Tous</button>
      <button *ngFor="let c of cats" class="fb" [class.actif]="cat===c.val" (click)="filtrer(c.val)">{{ c.icon }} {{ c.label }}</button>
    </div>

    <div *ngIf="loading" class="spinner"></div>

    <div *ngIf="!loading" class="grille">
      <div *ngFor="let s of liste" class="sc" [class.sel]="estSel(s._id)" [routerLink]="['/services',s._id]">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem">
          <span class="ctag">{{ icon(s.category) }} {{ label(s.category) }}</span>
          <span style="font-size:.72rem;color:#475569;background:#f1f5f9;padding:.15rem .5rem;border-radius:4px">{{ sub(s.subtype) }}</span>
        </div>
        <h3 style="font-size:.98rem;font-weight:700;margin:0 0 .35rem">{{ s.name }}</h3>
        <p style="font-size:.83rem;color:#475569;line-height:1.5;margin-bottom:.75rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">{{ s.description }}</p>
        <div style="display:flex;gap:.75rem;font-size:.78rem;color:#475569;margin-bottom:.75rem"><span>⏱ {{ s.duration }} min</span><span>🕐 {{ s.availableFrom }}–{{ s.availableTo }}</span></div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:.75rem;border-top:1px solid #f1f5f9">
          <span style="font-size:1.15rem;font-weight:800">{{ s.price | currency:'EUR':'symbol':'1.2-2' }}</span>
          <button *ngIf="auth.isClient()" class="btn btn-sm" [class.btn-primary]="!estSel(s._id)" [class.btn-success]="estSel(s._id)" (click)="$event.stopPropagation(); toggle(s)">{{ estSel(s._id) ? '✓ Ajouté' : 'Ajouter' }}</button>
        </div>
      </div>
      <div *ngIf="liste.length===0" class="empty-state" style="grid-column:1/-1"><p>😔 Aucun service</p></div>
    </div>

    <div *ngIf="auth.isClient() && sel.length>0" class="barre">
      <div style="display:flex;align-items:center;gap:1rem">
        <h4 style="margin:0;font-size:.95rem">🛒 {{ sel.length }} service(s)</h4>
        <span style="margin-left:auto">Total : <strong>{{ total | currency:'EUR':'symbol':'1.2-2' }}</strong></span>
        <button class="btn btn-primary" (click)="sf=!sf">{{ sf ? 'Annuler' : 'Réserver →' }}</button>
      </div>
      <div *ngIf="sf" style="margin-top:1rem;padding-top:1rem;border-top:1px solid #e2e8f0">
        <div class="alert alert-info">ℹ️ Renseignez les IDs de votre réservation parking.</div>
        <div *ngIf="errR" class="alert alert-danger">{{ errR }}</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1rem;margin-bottom:1rem">
          <div><label style="display:block;font-size:.82rem;font-weight:600;color:#475569;margin-bottom:.3rem">ID Réservation Parking *</label><input type="text" [(ngModel)]="pbId" placeholder="ObjectId..." style="width:100%;padding:.45rem .7rem;border:1.5px solid #e2e8f0;border-radius:8px;font-size:.88rem" /></div>
          <div><label style="display:block;font-size:.82rem;font-weight:600;color:#475569;margin-bottom:.3rem">ID Parking *</label><input type="text" [(ngModel)]="pId" placeholder="ObjectId..." style="width:100%;padding:.45rem .7rem;border:1.5px solid #e2e8f0;border-radius:8px;font-size:.88rem" /></div>
          <div><label style="display:block;font-size:.82rem;font-weight:600;color:#475569;margin-bottom:.3rem">Heure *</label><input type="datetime-local" [(ngModel)]="dt" [min]="minDt" style="width:100%;padding:.45rem .7rem;border:1.5px solid #e2e8f0;border-radius:8px;font-size:.88rem" /></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:.4rem;margin-bottom:1rem">
          <div *ngFor="let s of sel" style="display:flex;align-items:center;gap:.5rem;font-size:.85rem">
            <span>{{ icon(s.category) }} {{ s.name }}</span>
            <span style="margin-left:auto;font-weight:700">{{ s.price | currency:'EUR' }}</span>
            <button style="background:none;border:none;color:#dc2626;cursor:pointer" (click)="toggle(s)">✕</button>
          </div>
        </div>
        <button class="btn btn-primary btn-block" [disabled]="ec" (click)="confirmer()">{{ ec ? 'En cours...' : 'Confirmer la réservation' }}</button>
      </div>
    </div>
  `,
  styles: [`
    .filtres { display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1.5rem }
    .fb { padding:.35rem .9rem;border:1.5px solid #e2e8f0;border-radius:999px;background:#fff;font-size:.82rem;font-weight:600;cursor:pointer;color:#475569 }
    .fb.actif { background:#2563eb;border-color:#2563eb;color:#fff }
    .grille { display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:1.25rem;margin-bottom:2rem }
    .sc { background:#fff;border:2px solid #e2e8f0;border-radius:12px;padding:1.25rem;cursor:pointer;transition:all .2s }
    .sc:hover { border-color:#2563eb;transform:translateY(-2px) }
    .sc.sel { border-color:#16a34a;background:#f0fdf4 }
    .ctag { font-size:.75rem;font-weight:700;padding:.2rem .6rem;border-radius:6px;background:#e0f2fe;color:#075985 }
    .barre { position:sticky;bottom:1rem;background:#fff;border:2px solid #2563eb;border-radius:12px;padding:1rem 1.25rem;box-shadow:0 8px 32px rgba(37,99,235,.15) }
    .alert { padding:.75rem 1rem;border-radius:8px;margin-bottom:1rem;font-size:.88rem }
    .alert-success { background:#dcfce7;color:#14532d } .alert-danger { background:#fee2e2;color:#7f1d1d } .alert-info { background:#e0f2fe;color:#075985 }
    .spinner { width:36px;height:36px;border:3px solid #e2e8f0;border-top-color:#2563eb;border-radius:50%;animation:spin .7s linear infinite;margin:2rem auto }
    @keyframes spin { to { transform:rotate(360deg) } }
    .empty-state { text-align:center;padding:3rem;color:#94a3b8 }
  `],
})
export class ServiceListPage implements OnInit {
  services: Service[] = []; liste: Service[] = []; sel: Service[] = [];
  loading=false; err=''; ok=''; cat: ServiceCategory|''='';
  dt=''; minDt=''; pbId=''; pId=''; sf=false; errR=''; ec=false;
  readonly cats = Object.entries(CATEGORY_LABELS).map(([val,label])=>({val:val as ServiceCategory, label, icon:CATEGORY_ICONS[val as ServiceCategory]}));
  constructor(private api:ServiceApiService, public auth:AuthService){}
  ngOnInit(){ const now=new Date(); now.setMinutes(now.getMinutes()-now.getTimezoneOffset()); this.minDt=now.toISOString().slice(0,16); this.dt=this.minDt; this.charger(); }
  charger(){ this.loading=true; this.api.getServices().subscribe({ next:s=>{this.services=s;this.appliquer();this.loading=false;}, error:()=>{this.err='Impossible de charger. Backend démarré ?';this.loading=false;} }); }
  filtrer(c:ServiceCategory|''){ this.cat=c; this.appliquer(); }
  appliquer(){ this.liste=this.cat?this.services.filter(s=>s.category===this.cat):[...this.services]; }
  estSel(id:string){ return this.sel.some(s=>s._id===id); }
  toggle(s:Service){ if(!this.auth.isClient())return; const i=this.sel.findIndex(x=>x._id===s._id); if(i>=0)this.sel.splice(i,1); else this.sel.push(s); }
  get total(){ return this.sel.reduce((s,x)=>s+x.price,0); }
  confirmer(){
    if(!this.dt||!this.pbId||!this.pId){this.errR='Veuillez remplir tous les champs.';return;}
    this.ec=true; this.errR='';
    const dtos:CreateServiceBookingDto[]=this.sel.map(s=>({serviceId:s._id,parkingBookingId:this.pbId,parkingId:this.pId,scheduledAt:new Date(this.dt).toISOString()}));
    forkJoin(dtos.map(d=>this.api.createServiceBooking(d))).subscribe({
      next:()=>{this.ok=`${dtos.length} service(s) réservé(s) !`;this.sel=[];this.sf=false;this.ec=false;},
      error:e=>{this.errR=e.error?.message||'Erreur.';this.ec=false;}
    });
  }
  label(c:ServiceCategory){ return CATEGORY_LABELS[c]||c; }
  icon(c:ServiceCategory){  return CATEGORY_ICONS[c]||''; }
  sub(s:string){             return SUBTYPE_LABELS[s]||s; }
}
