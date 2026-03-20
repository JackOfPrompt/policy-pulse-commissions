import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface FilterOptions {
  productTypes: string[];
  providers: string[];
  sourceTypes: string[];
}

export function useCommissionReportFilters() {
  const { profile } = useAuth();
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    productTypes: [],
    providers: [],
    sourceTypes: []
  });
  const [loading, setLoading] = useState(false);

  const fetchFilterOptions = async () => {
    if (!profile?.org_id) return;

    try {
      setLoading(true);

      // Fetch product types directly from product_types table
      const { data: productTypesData, error: productError } = await supabase
        .from('product_types')
        .select('category')
        .eq('is_active', true);

      if (productError) throw productError;

      // Fetch unique providers from policies
      const { data: providersData, error: providerError } = await supabase
        .from('policies')
        .select('provider')
        .eq('org_id', profile.org_id)
        .eq('policy_status', 'active')
        .not('provider', 'is', null);

      if (providerError) throw providerError;

      // Fetch unique source types from policies
      const { data: sourceTypesData, error: sourceError } = await supabase
        .from('policies')
        .select('source_type')
        .eq('org_id', profile.org_id)
        .eq('policy_status', 'active')
        .not('source_type', 'is', null);

      if (sourceError) throw sourceError;

      // Process and deduplicate the data
      const productTypeRows = (productTypesData ?? []) as Array<{ category?: string | null }>;
      const providerRows = (providersData ?? []) as Array<{ provider?: string | null }>;
      const sourceTypeRows = (sourceTypesData ?? []) as Array<{ source_type?: string | null }>;

      const uniqueProductTypes: string[] = [...new Set(
        productTypeRows
          .map((item) => item.category)
          .filter((value): value is string => typeof value === 'string' && value.length > 0)
      )];

      const uniqueProviders: string[] = [...new Set(
        providerRows
          .map((item) => item.provider)
          .filter((value): value is string => typeof value === 'string' && value.length > 0)
      )];

      const uniqueSourceTypes: string[] = [...new Set(
        sourceTypeRows
          .map((item) => item.source_type)
          .filter((value): value is string => typeof value === 'string' && value.length > 0)
      )];

      setFilterOptions({
        productTypes: uniqueProductTypes,
        providers: uniqueProviders,
        sourceTypes: uniqueSourceTypes
      });

    } catch (error) {
      console.error('Error fetching filter options:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilterOptions();
  }, [profile?.org_id]);

  return {
    filterOptions,
    loading,
    refetchFilterOptions: fetchFilterOptions
  };
}