import { Component, OnInit } from '@angular/core';
import { CommonModule }      from '@angular/common';
import { FormsModule }       from '@angular/forms';
import { ServiceApiService } from '../service-api.service';
import { Service, ServiceCategory, CreateServiceDto, CATEGORY_LABELS, SUBTYPE_LABELS } from '../models/service.model';

const ST: Record<string,string[]> = { wash:['simple','complete','premium'], oil_change:['standard','synthetic','full_synthetic'], maintenance:['brakes','filters','tires','full_check'], inflation:['check_only','adjust'], inspection:['quick_check','full_inspection'] };

@Component({
  selector: 'app-manage-services-page', standalone: true, imports: [CommonModule, FormsModule],
  template: `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem">
      <h1 style="font-size:1.5rem;margin:0">Gérer mes services</h1>
      <button class="btn btn-primary" (click)="sf=!sf">{{ sf ? '✕ Fermer' : '+ Nouveau service' }}</button>
    </div>

    <div *ngIf="sf" style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:1.25rem;margin-bottom:1.5rem">
      <h3 style="margin-bottom:1rem;font-size:1rem">{{ eid ? 'Modifier' : 'Nouveau service' }}</h3>
      <div *ngIf="err" style="padding:.75rem 1rem;border-radius:8px;margin-bottom:1rem;font-size:.88rem;background:#fee2e2;color:#7f1d1d">{{ err }}</div>
      <div *ngIf="ok"  style="padding:.75rem 1rem;border-radius:8px;margin-bottom:1rem;font-size:.88rem;background:#dcfce7;color:#14532d">{{ ok }}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:1rem;margin-bottom:1rem">
        <div><label class="lbl">Nom *</label><input type="text" [(ngModel)]="f.name" class="inp" placeholder="ex: Lavage Complet" /></div>
        <div><label class="lbl">Catégorie *</label><select [(ngModel)]="f.category" (change)="f.subtype=''" class="inp"><option value="">Choisir...</option><option *ngFor="let c of cats" [value]="c">{{ catLabel(c) }}</option></select></div>
        <div><label class="lbl">Sous-type *</label><select [(ngModel)]="f.subtype" [disabled]="!f.category" class="inp"><option value="">Choisir...</option><option *ngFor="let s of getST()" [value]="s">{{ subLabel(s) }}</option></select></div>
        <div><label class="lbl">Prix (€) *</label><input type="number" [(ngModel)]="f.price" class="inp" min="0" step="0.5" /></div>
        <div><label class="lbl">Durée (min) *</label><input type="number" [(ngModel)]="f.duration" class="inp" min="5" step="5" /></div>
        <div><label class="lbl">ID Parking *</label><input type="text" [(ngModel)]="f.parkingId" class="inp" placeholder="ObjectId..." /></div>
        <div><label class="lbl">Capacité</label><input type="number" [(ngModel)]="f.maxSimultaneous" class="inp" min="1" /></div>
        <div><label class="lbl">De</label><input type="time" [(ngModel)]="f.availableFrom" class="inp" /></div>
        <div><label class="lbl">À</label><input type="time" [(ngModel)]="f.availableTo" class="inp" /></div>
        <div style="grid-column:1/-1"><label class="lbl">Description</label><textarea [(ngModel)]="f.description" rows="2" class="inp" placeholder="Description..."></textarea></div>
      </div>
      <div style="display:flex;gap:.75rem">
        <button class="btn btn-primary" [disabled]="ec" (click)="sauv()">{{ ec ? 'Enregistrement...' : (eid ? 'Modifier' : 'Créer') }}</button>
        <button class="btn btn-outline" (click)="reinit()">Annuler</button>
      </div>
    </div>

    <div *ngIf="loading" class="spinner"></div>

    <div *ngIf="!loading" style="overflow-x:auto">
      <table *ngIf="services.length>0" class="tab">
        <thead><tr><th>Nom</th><th>Catégorie</th><th>Prix</th><th>Durée</th><th>Statut</th><th>Actions</th></tr></thead>
        <tbody>
          <tr *ngFor="let s of services" [style.opacity]="s.isActive?1:0.5">
            <td><strong>{{ s.name }}</strong></td>
            <td>{{ catLabel(s.category) }} – {{ subLabel(s.subtype) }}</td>
            <td>{{ s.price | currency:'EUR' }}</td>
            <td>{{ s.duration }} min</td>
            <td><span [style.color]="s.isActive?'#16a34a':'#94a3b8'" style="font-weight:700;font-size:.82rem">{{ s.isActive?'● Actif':'○ Inactif' }}</span></td>
            <td style="display:flex;gap:.4rem">
              <button class="btn btn-sm btn-outline" (click)="edit(s)">✏️ Modifier</button>
              <button class="btn btn-sm btn-danger"  (click)="desact(s)">🗑️ Désactiver</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div *ngIf="services.length===0" class="empty-state"><p>Aucun service. Cliquez sur "+ Nouveau service".</p></div>
    </div>
  `,
  styles: [`
    .lbl { display:block;font-size:.82rem;font-weight:600;color:#475569;margin-bottom:.3rem }
    .inp { width:100%;padding:.45rem .7rem;border:1.5px solid #e2e8f0;border-radius:8px;font-size:.88rem;background:#fff }
    .tab { width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0 }
    .tab th { background:#f8fafc;padding:.75rem 1rem;text-align:left;font-size:.82rem;font-weight:700;color:#475569;border-bottom:1px solid #e2e8f0 }
    .tab td { padding:.75rem 1rem;font-size:.88rem;border-bottom:1px solid #f1f5f9 }
    .btn { display:inline-flex;align-items:center;padding:.4rem .9rem;border:none;border-radius:8px;font-size:.82rem;font-weight:600;cursor:pointer }
    .btn-sm{padding:.3rem .7rem;font-size:.8rem} .btn-primary{background:#2563eb;color:#fff} .btn-danger{background:#dc2626;color:#fff} .btn-outline{background:transparent;border:1.5px solid #2563eb;color:#2563eb}
    .spinner { width:36px;height:36px;border:3px solid #e2e8f0;border-top-color:#2563eb;border-radius:50%;animation:spin .7s linear infinite;margin:2rem auto }
    @keyframes spin { to{transform:rotate(360deg)} }
    .empty-state { text-align:center;padding:3rem;color:#94a3b8 }
  `],
})
export class ManageServicesPage implements OnInit {
  services:Service[]=[]; loading=false; sf=false; ec=false; eid:string|null=null; err=''; ok='';
  f:CreateServiceDto&{maxSimultaneous?:number}=this.vide();
  readonly cats:ServiceCategory[]=['wash','oil_change','maintenance','inflation','inspection'];
  constructor(private api:ServiceApiService){}
  ngOnInit(){ this.charger(); }
  charger(){ this.loading=true; this.api.getServices().subscribe({next:s=>{this.services=s;this.loading=false;},error:()=>{this.loading=false;}}); }
  getST(){ return this.f.category ? ST[this.f.category]||[] : []; }
  sauv(){
    this.err=''; this.ok='';
    if(!this.f.name||!this.f.category||!this.f.subtype||!this.f.price||!this.f.parkingId){this.err='Veuillez remplir tous les champs obligatoires.';return;}
    this.ec=true;
    const a=this.eid ? this.api.updateService(this.eid,this.f) : this.api.createService(this.f);
    a.subscribe({next:()=>{this.ok=this.eid?'Mis à jour !':'Créé !';this.ec=false;this.charger();if(!this.eid)this.reinit();},error:e=>{this.err=e.error?.message||'Erreur';this.ec=false;}});
  }
  edit(s:Service){ this.eid=s._id; this.sf=true; this.f={name:s.name,category:s.category,subtype:s.subtype,description:s.description,price:s.price,duration:s.duration,parkingId:typeof s.parkingId==='string'?s.parkingId:(s.parkingId as any)._id,maxSimultaneous:s.maxSimultaneous,availableFrom:s.availableFrom,availableTo:s.availableTo}; }
  desact(s:Service){ if(!confirm(`Désactiver "${s.name}" ?`))return; this.api.deleteService(s._id).subscribe({next:()=>this.charger(),error:e=>alert(e.error?.message)}); }
  reinit(){ this.f=this.vide(); this.eid=null; this.sf=false; this.err=''; this.ok=''; }
  private vide():CreateServiceDto&{maxSimultaneous?:number}{ return {name:'',category:'' as ServiceCategory,subtype:'',price:0,duration:30,parkingId:'',maxSimultaneous:1,availableFrom:'08:00',availableTo:'19:00'}; }
  catLabel(c:string){ return CATEGORY_LABELS[c as ServiceCategory]||c; }
  subLabel(s:string){ return SUBTYPE_LABELS[s]||s; }
}
