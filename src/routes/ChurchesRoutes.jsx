import React from 'react';
import { AuthRoute } from './ProtectedRoutes';
import { ROUTES } from './routeConfig';
import ChurchesList from '../pages/ChurchesList.jsx';
import ChurchAdd from '../pages/ChurchAdd.jsx';
import ChurchEdit from '../pages/ChurchEdit.jsx';
import ChurchDetail from '../pages/ChurchDetail.jsx';

export const ChurchesRoutes = () => (
  <>
    <AuthRoute path={ROUTES.CHURCHES} element={<ChurchesList />} />
    <AuthRoute path={ROUTES.CHURCHES_ADD} element={<ChurchAdd />} />
    <AuthRoute path={ROUTES.CHURCHES_EDIT} element={<ChurchEdit />} />
    <AuthRoute path={ROUTES.CHURCHES_DETAIL} element={<ChurchDetail />} />
  </>
);

export default ChurchesRoutes;
