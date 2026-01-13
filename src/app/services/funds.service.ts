import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

// Interfaces for type safety
export interface Fund {
  id: number;
  name: string;
  balance: number;
  description: string;
  risk: string;
  return: string;
}

export interface User {
  id: number;
  name: string;
  balance: number;
  subscriptions: Fund[];
}

export interface Transaction {
  id?: string | number;
  date: Date;
  fundName: string;
  amount: number;
  status: string;
  notificationMethod?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FundsService {
  // Base URL for the mock API (json-server)
  private apiUrl = 'http://localhost:3000';

  constructor(private http: HttpClient) { }

  /**
   * Get all available funds from the API
   * @returns Observable<Fund[]> - Stream of funds data
   */
  getFunds(): Observable<Fund[]> {
    return this.http.get<Fund[]>(`${this.apiUrl}/funds`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get user information including balance and subscriptions
   * @returns Observable<User> - User data stream
   */
  getUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/user`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Update user balance and subscriptions
   * @param user - Updated user object
   * @returns Observable<User> - Updated user data
   */
  updateUser(user: User): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/user`, user).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get transaction history
   * @returns Observable<Transaction[]> - Transactions stream
   */
  getTransactions(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${this.apiUrl}/transactions`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Add a new transaction to the history
   * @param transaction - Transaction to add
   * @returns Observable<Transaction> - Created transaction
   */
  addTransaction(transaction: Transaction): Observable<Transaction> {
    return this.http.post<Transaction>(`${this.apiUrl}/transactions`, transaction).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Create a new fund
   * @param fund - Fund to create
   */
  addFund(fund: Fund): Observable<Fund> {
    return this.http.post<Fund>(`${this.apiUrl}/funds`, fund).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Delete a fund by id
   * @param id - Fund id
   */
  deleteFund(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/funds/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Delete a transaction by id
   * @param id - Transaction id
   */
  deleteTransaction(id: string | number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/transactions/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Centralized error handling for HTTP requests
   * @param error - HTTP error response
   * @returns Observable<never> - Error observable
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred!';

    if (error.error instanceof ErrorEvent) {
      // Client-side or network error
      errorMessage = `Client Error: ${error.error.message}`;
    } else {
      // Backend returned an unsuccessful response code
      errorMessage = `Server Error: ${error.status} - ${error.message}`;
    }

    console.error('FundsService Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
