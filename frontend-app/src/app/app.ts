import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

type Risk = {
  score: number | null;
  category: string;
  signals: string[];
  recommendedAction: string;
};
type Borrower = {
  id: string;
  name: string;
  emiAmount: number;
  outstandingBalance: number;
  nextDueDate: string;
  risk: Risk;
};

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private http = inject(HttpClient);
  private base = 'http://localhost:3000/api';
  token = '';
  email = 'analyst@test.com';
  password = 'demo123';
  error = '';
  borrowers: Borrower[] = [];
  selected?: Borrower;
  summary: any;
  search = '';
  filter = 'All';
  filters = ['All', 'Critical', 'High Risk', 'Watchlist', 'Low'];
  explanation: any;
  simulation: any;
  role = '';
  borrowerId = '';
  borrower?: Borrower;

  ngOnInit() {
    this.token = sessionStorage.getItem('token') || '';
    this.role = sessionStorage.getItem('role') || '';
    this.borrowerId = sessionStorage.getItem('borrowerId') || '';

    if (this.token) {
      if (this.role === 'analyst') {
        this.load();
      } else if (this.role === 'borrower') {
        this.loadBorrower();
      }
    }
  }
  headers() {
    return new HttpHeaders({ Authorization: `Bearer ${this.token}` });
  }

  login() {
    this.error = '';

    this.http
      .post<any>(`${this.base}/auth/login`, {
        email: this.email,
        password: this.password,
      })
      .subscribe({
        next: (r) => {
          this.token = r.token;
          this.role = r.user.role;
          this.borrowerId = r.user.id;

          sessionStorage.setItem('token', r.token);
          sessionStorage.setItem('role', r.user.role);
          sessionStorage.setItem('borrowerId', r.user.id);

          if (this.role === 'analyst') {
            this.load();
          } else {
            this.loadBorrower();
          }
        },
        error: (e) => (this.error = e.error?.error || 'Login failed'),
      });
  }

  loadBorrower() {
    this.http
      .get<Borrower>(`${this.base}/borrowers/${this.borrowerId}`, { headers: this.headers() })
      .subscribe({
        next: (r) => (this.borrower = r),
        error: (e) => (this.error = e.error?.error || 'Could not load borrower details'),
      });
  }

  load() {
    this.http.get<Borrower[]>(`${this.base}/borrowers`, { headers: this.headers() }).subscribe({
      next: (r) => {
        this.borrowers = r;
        this.selected = r[0];
      },
      error: (e) => (this.error = e.error?.error || 'Could not load borrowers'),
    });

    this.http.get<any>(`${this.base}/dashboard/summary`, { headers: this.headers() }).subscribe({
      next: (r) => (this.summary = r),
      error: () => {},
    });
  }

  logout() {
    sessionStorage.clear();
    this.token = '';
    this.role = '';
    this.borrowerId = '';
    this.borrowers = [];
    this.borrower = undefined;
    this.selected = undefined;
  }

  filtered() {
    return this.borrowers.filter(
      (b) =>
        (this.filter === 'All' || b.risk.category === this.filter) &&
        `${b.id} ${b.name}`.toLowerCase().includes(this.search.toLowerCase()),
    );
  }
  select(b: Borrower) {
    this.selected = b;
    this.explanation = null;
    this.simulation = null;
  }
  classFor(c: string) {
    return c === 'Critical'
      ? 'critical'
      : c === 'High Risk'
        ? 'high'
        : c === 'Watchlist'
          ? 'watch'
          : c === 'Low'
            ? 'low'
            : 'unknown';
  }
  loadExplanation() {
    console.log('select');
    if (!this.selected) return;
    this.http
      .get<any>(`${this.base}/borrowers/${this.selected.id}/explanation`, {
        headers: this.headers(),
      })
      .subscribe({
        next: (r) => (this.explanation = r),
        error: (e) => (this.error = e.error?.error || 'Explanation unavailable'),
      });
  }
  simulate() {
    if (!this.selected) return;
    this.http
      .post<any>(
        `${this.base}/borrowers/${this.selected.id}/simulate-missed-emi`,
        {},
        { headers: this.headers() },
      )
      .subscribe({
        next: (r) => (this.simulation = r),
        error: (e) => (this.error = e.error?.error || 'Simulation unavailable'),
      });
  }
}
