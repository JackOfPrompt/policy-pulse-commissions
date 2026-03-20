import React, { useEffect, useState, useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAssets } from '@/hooks/useAssets';
import AssetInventoryTab from './AssetInventoryTab';
import AssignmentsTab from './AssignmentsTab';
import AssetTypesTab from './AssetTypesTab';

const HRAssetsView: React.FC = () => {
  const assets = useAssets();

  useEffect(() => {
    assets.fetchAssets();
    assets.fetchAssetTypes();
  }, []);

  return (
    <Tabs defaultValue="inventory" className="space-y-4">
      <TabsList>
        <TabsTrigger value="inventory">Asset Inventory</TabsTrigger>
        <TabsTrigger value="assignments">Assignments</TabsTrigger>
        <TabsTrigger value="types">Asset Types</TabsTrigger>
      </TabsList>

      <TabsContent value="inventory">
        <AssetInventoryTab assetsHook={assets} />
      </TabsContent>
      <TabsContent value="assignments">
        <AssignmentsTab assetsHook={assets} />
      </TabsContent>
      <TabsContent value="types">
        <AssetTypesTab assetsHook={assets} />
      </TabsContent>
    </Tabs>
  );
};

export default HRAssetsView;
