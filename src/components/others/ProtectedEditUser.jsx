import React from 'react';
import EditUser from '../../pages/EditUser.jsx';
import DjangoPermissionGuard from '../shared/DjangoPermissionGuard.jsx';

const ProtectedEditUser = (props) => {
  return (
    <DjangoPermissionGuard permission="accounts.change_profile">
      <EditUser {...props} />
    </DjangoPermissionGuard>
  );
};

export default ProtectedEditUser;
