import { Component, OnInit } from '@angular/core';
import { CommonModule }      from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ServiceApiService } from '../service-api.service';
import { AuthService }       from '../../core/interceptors/auth.service';
import { CATEGORY_LABELS, CATEGORY_ICONS, SUBTYPE_LABELS } from '../models/service.model';

@Component({
  selector: 'app-service-detail-page', standalone: true, imports: [CommonModule, RouterLink],
  template: `
    <div *ngIf="loading" class="spinner"></div>
    <div *ngIf="!loading && s">
      <a routerLink="/services" style="display:inline-block;margin-bottom:1rem;color:#2563eb;text-decoration:none;font-size:.88rem">← Retour</a>
      <div style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:1.25rem;margin-bottom:1.5rem">
        <div style="display:flex;align-items:flex-start;gap:1rem;margin-bottom:1rem">
          <span style="font-size:2.5rem">{{ getIcon() }}</span>
          <div><span style="font-size:.75rem;font-weight:700;padding:.2rem .6rem;border-radius:6px;background:#f1f5f9;color:#475569">{{ getLabel() }} – {{ getSub() }}</span><h1 style="font-size:1.5rem;margin:.4rem 0 0">{{ s.name }}</h1></div>
        </div>
        <p style="color:#475569;line-height:1.6;margin-bottom:1.5rem">{{ s.description }}</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:1rem;margin-bottom:1.5rem">
          <div style="background:#f8fafc;border-radius:8px;padding:.75rem"><span style="display:block;font-size:.75rem;color:#475569;font-weight:600;margin-bottom:.25rem">Prix</span><span style="font-size:1.2rem;font-weight:700;color:#2563eb">{{ s.price | currency:'EUR':'symbol':'1.2-2' }}</span></div>
          <div style="background:#f8fafc;border-radius:8px;padding:.75rem"><span style="display:block;font-size:.75rem;color:#475569;font-weight:600;margin-bottom:.25rem">Durée</span><span style="font-size:1rem;font-weight:700">{{ s.duration }} min</span></div>
          <div style="background:#f8fafc;border-radius:8px;padding:.75rem"><span style="display:block;font-size:.75rem;color:#475569;font-weight:600;margin-bottom:.25rem">Disponible</span><span style="font-size:1rem;font-weight:700">{{ s.availableFrom }} – {{ s.availableTo }}</span></div>
        </div>
        <a *ngIf="auth.isClient()" routerLink="/services" style="display:inline-flex;align-items:center;padding:.45rem 1rem;background:#2563eb;color:#fff;border-radius:8px;font-weight:600;text-decoration:none">← Retour pour réserver</a>
      </div>
      <div *ngIf="avis.length>0" style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;padding:1.25rem">
        <h3 style="margin-bottom:1rem">⭐ Avis récents</h3>
        <div *ngFor="let a of avis" style="border-bottom:1px solid #f1f5f9;padding-bottom:.75rem;margin-bottom:.75rem">
          <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:.25rem">
            <strong>{{ a.clientId?.name || 'Anonyme' }}</strong>
            <span style="color:#f59e0b">{{ etoiles(a.rating) }}</span>
            <span style="font-size:.75rem;color:#94a3b8;margin-left:auto">{{ a.createdAt | date:'dd/MM/yyyy' }}</span>
          </div>
          <p *ngIf="a.comment" style="font-size:.85rem;color:#475569;font-style:italic;margin:0">"{{ a.comment }}"</p>
        </div>
      </div>
    </div>
    <div *ngIf="!loading && !s" class="empty-state"><p>Service introuvable.</p><a routerLink="/services" style="display:inline-block;padding:.45rem 1rem;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none">← Retour</a></div>
  `,
  styles: [`.spinner{width:36px;height:36px;border:3px solid #e2e8f0;border-top-color:#2563eb;border-radius:50%;animation:spin .7s linear infinite;margin:2rem auto} @keyframes spin{to{transform:rotate(360deg)}} .empty-state{text-align:center;padding:3rem;color:#94a3b8}`],
})
export class ServiceDetailPage implements OnInit {
  s:any; avis:any[]=[]; loading=false;
  constructor(private route:ActivatedRoute, private api:ServiceApiService, public auth:AuthService){}
  ngOnInit(){ const id=this.route.snapshot.paramMap.get('id'); if(!id)return; this.loading=true; this.api.getServiceById(id).subscribe({ next:res=>{this.s=res;this.avis=res.derniersAvis||[];this.loading=false;}, error:()=>{this.loading=false;} }); }
  getIcon(){  return this.s ? CATEGORY_ICONS[this.s.category as keyof typeof CATEGORY_ICONS]||'' : ''; }
  getLabel(){ return this.s ? CATEGORY_LABELS[this.s.category as keyof typeof CATEGORY_LABELS]||'' : ''; }
  getSub(){   return this.s ? SUBTYPE_LABELS[this.s.subtype]||'' : ''; }
  etoiles(n:number){ const f=Math.round(n); return '★'.repeat(f)+'☆'.repeat(5-f); }
}
