import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('creates the application shell', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the Loan Risk Early Warning heading when signed out', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Loan Risk Early Warning');
    expect(compiled.textContent).toContain('Sign in to the demo');
  });

  it('fills the selected demo account credentials', () => {
    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.useDemo('borrower@test.com');
    expect(fixture.componentInstance.email).toBe('borrower@test.com');
    expect(fixture.componentInstance.password).toBe('demo123');
  });
});
