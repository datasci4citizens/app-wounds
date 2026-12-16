'use client';

import { AlertCircle } from 'lucide-react';
import { useGoogleLogin } from '@/features/auth/useGoogleLogin';

export default function LoginPage() {
  const { signInWithGoogle, isLoading, error } = useGoogleLogin();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-slate-50">
      <title>Login - Cicatrizando</title>
      <div className="w-full max-w-sm flex flex-col items-center">
        <div className="w-20 h-20 bg-teal-500 rounded-full flex items-center justify-center mb-6">
          <svg width="87" height="112" viewBox="0 0 87 112" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M87 56.311C87 80.6777 67.5244 100.431 43.5 100.431C19.4756 100.431 0 80.6777 0 56.311C0 31.9443 19.4756 12.1912 43.5 12.1912C67.5244 12.1912 87 31.9443 87 56.311Z" fill="#0120AC" />
            <path d="M37.4243 12.8055C41.6657 2.71955 53.1654 -1.96946 63.1096 2.33233L69.1115 4.92868C79.0558 9.23046 83.6789 20.894 79.4375 30.98L50.7519 99.1945C46.5106 109.28 35.0109 113.969 25.0666 109.668L19.0647 107.071C9.12047 102.77 4.49735 91.106 8.7387 81.02L37.4243 12.8055Z" fill="#FCE2ED" />
            <path fillRule="evenodd" clipRule="evenodd" d="M36.7575 12.517C41.1559 2.05751 53.0815 -2.80516 63.3941 1.65595L69.3959 4.2523C79.7085 8.71341 84.5028 20.8089 80.1044 31.2684L51.4188 99.483C47.0204 109.942 35.0947 114.805 24.7822 110.344L18.7803 107.748C8.46773 103.287 3.67339 91.1911 8.07183 80.7316L36.7575 12.517ZM62.8252 3.0087C53.2492 -1.13375 42.1755 3.38159 38.0912 13.094L9.40558 81.3085C5.32132 91.0209 9.7732 102.252 19.3491 106.395L25.351 108.991C34.927 113.134 46.0008 108.618 50.085 98.906L78.7707 30.6915C82.8549 20.9791 78.403 9.74752 68.8271 5.60506L62.8252 3.0087Z" fill="#0120AC" />
            <path d="M31.3229 38.4363C31.9396 36.9371 33.6378 36.2288 35.116 36.8543L63.2183 48.7458C64.6964 49.3713 65.3948 51.0937 64.7781 52.5929L55.9563 74.0391C55.3396 75.5383 53.6414 76.2466 52.1633 75.6211L24.061 63.7295C22.5828 63.1041 21.8845 61.3817 22.5012 59.8825L31.3229 38.4363Z" fill="#0120AC" />
            <path d="M32.2341 54.0168C32.2341 53.2046 32.8832 52.5461 33.6841 52.5461H40.1221V46.0164C40.1221 45.2099 40.6 44.5457 41.5721 44.5457H46.0961C46.7625 44.5457 47.5461 45.2076 47.5461 46.0164V52.5461H53.9841C54.7849 52.5461 55.4341 53.2046 55.4341 54.0168V58.6052C55.4341 59.4175 54.7849 60.0759 53.9841 60.0759H47.5461V66.6056C47.5461 67.4149 46.8896 68.0763 46.0961 68.0763H41.5721C40.6 68.0763 40.1221 67.4214 40.1221 66.6056V59.8825L33.6841 60.0759C32.8832 60.0759 32.2341 59.4175 32.2341 58.6053V54.0168Z" fill="#FCE2ED" />
            <path d="M41.5721 68.0763C40.6 68.0763 40.1221 67.4179 40.1221 66.6056V59.8825L33.6841 60.0759C32.8657 60.0759 32.2341 59.4191 32.2341 58.6053V54.0168C32.2341 53.206 32.881 52.5461 33.6841 52.5461H40.1221V46.0164C40.1221 45.2042 40.6 44.5457 41.5721 44.5457H46.0961C46.7625 44.5457 47.5461 45.2042 47.5461 46.0164V52.5461H53.9841C54.7896 52.5461 55.4341 53.206 55.4341 54.0168V58.6052C55.4341 59.4277 54.7375 60.0759 53.9841 60.0759H47.5461V66.6056C47.5461 67.4149 46.8896 68.0763 46.0961 68.0763H41.5721Z" fill="#FCE2ED" />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-primary mb-2">Cicatrizando</h1>
        <p className="text-slate-500 text-center mb-8 text-sm">
          Acompanhamento clínico de feridas complexas.
        </p>

        {error && (
          <div
            role="alert"
            className="w-full mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={signInWithGoogle}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-3 bg-white border border-slate-300 text-slate-700 px-4 py-3 rounded-lg font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <span>Conectando...</span>
          ) : (
            <>
              {/* Ícone Genérico do Google (SVG) */}
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Entrar com Google
            </>
          )}
        </button>
      </div>
    </main>
  );
}
