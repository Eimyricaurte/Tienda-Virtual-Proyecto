import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-mostrar-productos',
  templateUrl: './mostrar.html',
  styleUrls: ['./mostrar.css'],
  standalone: true,
  imports: [CommonModule, RouterModule, HttpClientModule]
})
export class MostrarComponent {

  cartCount = 0;
  mobileOpen = false;
  productos: any[] = [];
  userCorreo: string | null = null;

  private apiListarCatalogo = 'http://localhost:8081/producto/listarCatalogoUsuario/';
  private apiBuscarPorNombre = 'http://localhost:8081/producto/buscarProductoNombre/';

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit() {
    const st: any = history.state;
    if (st?.correo) {
      this.userCorreo = st.correo;
      console.log('Correo recibido (state):', this.userCorreo);
      localStorage.setItem('userCorreo', this.userCorreo ?? '');
    }

    const qpCorreo = new URLSearchParams(window.location.search).get('correo');
    if (qpCorreo) {
      this.userCorreo = qpCorreo;
      console.log('Correo recibido (queryParam):', this.userCorreo);
      localStorage.setItem('userCorreo', this.userCorreo ?? '');
    }

    if (!this.userCorreo) {
      const stored = localStorage.getItem('userCorreo');
      if (stored) {
        this.userCorreo = stored;
        console.log('Correo recuperado (localStorage):', this.userCorreo);
      } else {
        console.log('No se detectó correo de usuario (state|query|localStorage).');
      }
    }

    this.cargarProductos();
  }


  addToCart(p: any) {
    if (!this.userCorreo) {
      alert('No se ha identificado un usuario. Por favor inicia sesión o pasa el correo en la URL.');
      return;
    }

    const payload = {
      facturaEntity: { usuario: { correo: this.userCorreo } },
      producto: { codigo: p.codigo },
      cantidad: 1,
      precioTotal: p.precio
    };

    const url = 'http://localhost:8081/venta/saveProductoCompra/';

    this.http.post(
      url,
      payload
    ).subscribe({
      next: (res) => {
        console.log('Producto agregado:', res);
        this.cartCount++;
        alert(`Se agregó "${p.nombre}" al carrito.`);

        this.cargarProductos();
      },
      error: (err) => {
        console.error('Error al agregar producto:', err);
        alert('No se pudo agregar el producto.');
      }
    });
  }

  resetSearch() {
    const input = document.querySelector('.search-wrap input') as HTMLInputElement | null;
    if (input) input.value = '';

    this.router.navigate(
      ['/gestion-productos'],
      {
        queryParams: { correo: this.userCorreo ?? '' },
        state: { correo: this.userCorreo ?? '' }
      }
    );

    this.cargarProductos();
  }

  verDetalle(prod: any) {
    if (!prod?.nombre) return;

    if (!this.userCorreo) {
      this.userCorreo = localStorage.getItem('userCorreo');
      if (!this.userCorreo) {
        alert('Usuario no identificado. No se puede abrir detalle.');
        return;
      }
    }

    this.router.navigate(
      ['/gestion-productos/mostrar-producto'],
      {
        queryParams: { nombre: prod.nombre, correo: this.userCorreo ?? '' },
        state: { correo: this.userCorreo ?? '' }
      }
    );
  }

  cargarProductos() {
    this.http.get<any>(this.apiListarCatalogo).subscribe({
      next: (data) => {
        this.productos = data.lista || [];
      },
      error: (err) => {
        console.error('Error cargando productos:', err);
      }
    });
  }

  buscar(nombre: string | null | undefined) {
    const q = (nombre || '').trim();
    if (!q) {
      this.cargarProductos();
      return;
    }

    const url = this.apiBuscarPorNombre + encodeURIComponent(q);

    this.http.get<any>(url)
      .pipe(catchError(err => {
        console.error('Error en búsqueda:', err);
        return of(null);
      }))
      .subscribe(resp => {
        if (!resp) return;

        this.productos = Array.isArray(resp.lista) ? resp.lista : [];
        if (this.productos.length === 0) {
          alert('No se encontraron productos.');
        }
      });
  }
}
