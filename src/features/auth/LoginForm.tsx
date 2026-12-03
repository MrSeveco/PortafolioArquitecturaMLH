"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

export function LoginForm({ disabled = false }: { disabled?: boolean }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
        >
          Correo electrónico
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={disabled || isPending}
          className="w-full border border-slate-gray/40 bg-paper px-3.5 py-2.5 text-sm text-carbon transition-colors focus:border-gold focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block font-display text-xs uppercase tracking-widest text-slate-blue"
        >
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={disabled || isPending}
          className="w-full border border-slate-gray/40 bg-paper px-3.5 py-2.5 text-sm text-carbon transition-colors focus:border-gold focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {state.error && (
        <p
          role="alert"
          className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled || isPending}
        className="w-full bg-deep px-6 py-3 font-display text-xs uppercase tracking-widest text-white transition-colors hover:bg-gold hover:text-carbon disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}
