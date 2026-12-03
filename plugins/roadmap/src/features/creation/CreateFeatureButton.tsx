import { useState } from 'react';
import { Button } from '@backstage/ui';
import { RiAddLine } from '@remixicon/react';
import { CreateFeatureModal } from './CreateFeatureModal';
import { usePermission } from '@backstage/plugin-permission-react';
import { roadmapCreatePermission } from '@rothenbergt/backstage-plugin-roadmap-common';

export const CreateFeatureButton = () => {
  const { allowed } = usePermission({ permission: roadmapCreatePermission });
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!allowed) return null;

  return (
    <>
      <Button
        variant="primary"
        iconStart={<RiAddLine />}
        onPress={() => setIsModalOpen(true)}
      >
        Suggest Feature
      </Button>

      <CreateFeatureModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};
