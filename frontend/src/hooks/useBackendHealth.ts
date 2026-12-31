import { useEffect, useState } from 'react';

import { getHealth, isMockMode } from '../services/api';

export type BackendStatus = 'checking' | 'mock' | 'online' | 'offline';

export interface BackendHealthState {
  status: BackendStatus;
  version: string | null;
  service: string | null;
}

/**
 * Calls GET /api/v1/health on mount (or the mock health response in mock
 * mode) so the layout can show whether the API is reachable.
 */
export function useBackendHealth(): BackendHealthState {
  const [health, setHealth] = useState<BackendHealthState>({
    status: 'checking',
    version: null,
    service: null,
  });

  useEffect(() => {
    let active = true;

    getHealth()
      .then((response) => {
        if (!active) {
          return;
        }
        setHealth({
          status: isMockMode ? 'mock' : 'online',
          version: response.version,
          service: response.service,
        });
      })
      .catch(() => {
        if (active) {
          setHealth({ status: 'offline', version: null, service: null });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return health;
}
