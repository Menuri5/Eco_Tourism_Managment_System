
/**
 * AddDestinationPage - Opens the existing
 * destination management form in add mode.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import ManageDestinationsPage from './ManageDestinationsPage';

export default function AddDestinationPage() {
  const navigate = useNavigate();

  return (
    <ManageDestinationsPage
      initialAddOpen={true}
      onCloseAddMode={() =>
        navigate('/admin/manage-destinations', {
          replace: true,
        })
      }
    />
  );
}
