import { useQuery } from '@tanstack/react-query';
import { getContext } from '@microsoft/power-apps/app';

type LaunchParameters = Record<string, string>;

function normalizeQueryParams(value: unknown): LaunchParameters {
  if (!value || typeof value !== 'object') return {};

  return Object.entries(value).reduce((parameters: LaunchParameters, [key, entry]: [string, unknown]) => {
    if (typeof entry === 'string') parameters[key.toLowerCase()] = entry.trim();
    return parameters;
  }, {});
}

export const useLaunchParameters = () => {
  return useQuery({
    queryKey: ['launch-parameters'],
    queryFn: async (): Promise<LaunchParameters> => {
      const context = await getContext();
      return normalizeQueryParams(context.app?.queryParams);
    },
    retry: 1,
  });
};
