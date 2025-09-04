import React, { useEffect, useState } from 'react';
import MainLayout from '../layout/MainLayout';
import { useAuth } from '../../hooks/useAuth';

// Placeholder chart components (simple SVGs) – can be replaced with chart lib later
const BarChart = ({ data, height = 160 }) => {
  const max = Math.max(...data.map(d => d.value), 1);
  const barWidth = 100 / data.length;
  return (
    <svg viewBox={`0 0 100 ${height}`} className="w-full">
      {data.map((d, i) => {
        const barHeight = (d.value / max) * (height - 20);
        return (
          <g key={d.label} transform={`translate(${i * barWidth},0)`}>
            <rect
              x={barWidth * 0.15}
              y={height - barHeight - 20}
              width={barWidth * 0.7}
              height={barHeight}
              rx={2}
              className="fill-primary-500 hover:fill-primary-600 transition-colors"
            />
            <text
              x={barWidth / 2}
              y={height - 6}
              textAnchor="middle"
              className="fill-gray-600 text-[3px] md:text-[4px]"
            >{d.label}</text>
            <text
              x={barWidth / 2}
              y={height - barHeight - 24}
              textAnchor="middle"
              className="fill-primary-700 font-semibold text-[4px]"
            >{d.value}</text>
          </g>
        );
      })}
    </svg>
  );
};

const DonutChart = ({ segments, size = 160 }) => {
  const total = segments.reduce((a, b) => a + b.value, 0) || 1;
  let cumulative = 0;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative flex items-center justify-center" style={{width: size, height: size}}>
      <svg viewBox="0 0 200 200" className="rotate-[-90deg]">
        <circle cx="100" cy="100" r={radius} fill="none" stroke="#eee" strokeWidth={20} />
        {segments.map((s, i) => {
          const portion = s.value / total;
          const dash = portion * circumference;
          const gap = circumference - dash;
          const circle = (
            <circle
              key={i}
              cx="100" cy="100" r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={20}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={cumulative}
              className="transition-all"
            />
          );
          cumulative -= dash;
          return circle;
        })}
      </svg>
      <div className="absolute text-center rotate-[90deg]">
        <p className="text-sm font-medium text-gray-500">Total</p>
        <p className="text-xl font-bold text-gray-900">{total}</p>
      </div>
    </div>
  );
};

const ProjectOfficerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalChurches: 0,
    churchesUganda: 0,
    churchesAbroad: 0,
    totalMembers: 0,
    maleMembers: 0,
    femaleMembers: 0,
    membersBelow18: 0,
    membersAbove60: 0,
    recentGrowth: [],
  });

  useEffect(() => {
    // Placeholder mock data (replace with API call)
    const mock = {
      totalChurches: 128,
      churchesUganda: 94,
      churchesAbroad: 34,
      totalMembers: 7420,
      maleMembers: 3460,
      femaleMembers: 3960,
      membersBelow18: 1325,
      membersAbove60: 410,
      recentGrowth: [
        { label: 'Jan', value: 120 },
        { label: 'Feb', value: 135 },
        { label: 'Mar', value: 160 },
        { label: 'Apr', value: 190 },
        { label: 'May', value: 210 },
        { label: 'Jun', value: 240 },
      ],
    };
    setStats(mock);
  }, []);

  const memberGenderSegments = [
    { label: 'Male', value: stats.maleMembers, color: '#2563eb' },
    { label: 'Female', value: stats.femaleMembers, color: '#db2777' },
  ];

  const ageDistribution = [
    { label: '<18', value: stats.membersBelow18 },
    { label: '18-60', value: stats.totalMembers - stats.membersBelow18 - stats.membersAbove60 },
    { label: '60+', value: stats.membersAbove60 },
  ];

  return (
    <MainLayout
      title="Project Officer Dashboard"
      subtitle={`Welcome, ${user?.first_name || user?.username}`}
    >
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-5 flex items-start">
            <div className="p-3 rounded-md bg-primary-100 text-primary-600 mr-4"><i className="fas fa-church"></i></div>
            <div>
              <p className="text-sm text-gray-500">Total Churches</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalChurches}</p>
              <p className="text-xs text-gray-400">Uganda {stats.churchesUganda} / Abroad {stats.churchesAbroad}</p>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-5 flex items-start">
            <div className="p-3 rounded-md bg-secondary-100 text-secondary-600 mr-4"><i className="fas fa-users"></i></div>
            <div>
              <p className="text-sm text-gray-500">Total Members</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalMembers.toLocaleString()}</p>
              <p className="text-xs text-gray-400">Active across all churches</p>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-5 flex items-start">
            <div className="p-3 rounded-md bg-accent-100 text-accent-600 mr-4"><i className="fas fa-male"></i></div>
            <div>
              <p className="text-sm text-gray-500">Male Members</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.maleMembers.toLocaleString()}</p>
              <p className="text-xs text-gray-400">{((stats.maleMembers / (stats.totalMembers||1))*100).toFixed(1)}%</p>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-5 flex items-start">
            <div className="p-3 rounded-md bg-pink-100 text-pink-600 mr-4"><i className="fas fa-female"></i></div>
            <div>
              <p className="text-sm text-gray-500">Female Members</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.femaleMembers.toLocaleString()}</p>
              <p className="text-xs text-gray-400">{((stats.femaleMembers / (stats.totalMembers||1))*100).toFixed(1)}%</p>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6 col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Recent Member Growth</h3>
              <span className="text-xs text-gray-500">Last 6 months</span>
            </div>
            <BarChart data={stats.recentGrowth} height={80} />
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Gender Distribution</h3>
            <DonutChart segments={memberGenderSegments} />
            <div className="flex justify-center space-x-4 mt-4 text-sm">
              {memberGenderSegments.map(s => (
                <div key={s.label} className="flex items-center space-x-1">
                  <span className="inline-block w-3 h-3 rounded-sm" style={{background:s.color}}></span>
                  <span className="text-gray-600">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Age Distribution & Church Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6 lg:col-span-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Age Distribution</h3>
            <div className="space-y-3">
              {ageDistribution.map(a => {
                const pct = ((a.value / (stats.totalMembers||1)) * 100).toFixed(1);
                return (
                  <div key={a.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{a.label}</span>
                      <span className="text-gray-900 font-medium">{a.value.toLocaleString()} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded">
                      <div className="h-2 rounded bg-primary-500" style={{width: pct + '%'}}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 lg:col-span-2">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Church Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-500">Uganda Churches</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-primary-100 text-primary-700">{((stats.churchesUganda / (stats.totalChurches||1))*100).toFixed(1)}%</span>
                </div>
                <p className="text-xl font-semibold text-gray-900">{stats.churchesUganda}</p>
                <p className="text-xs text-gray-400">Across all districts</p>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-500">International</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-secondary-100 text-secondary-700">{((stats.churchesAbroad / (stats.totalChurches||1))*100).toFixed(1)}%</span>
                </div>
                <p className="text-xl font-semibold text-gray-900">{stats.churchesAbroad}</p>
                <p className="text-xs text-gray-400">Outside Uganda</p>
              </div>
              <div className="p-4 border rounded-lg md:col-span-2">
                <p className="text-sm text-gray-500 mb-2">Key Focus Areas</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-700 list-disc list-inside">
                  <li>Support growth in emerging districts</li>
                  <li>Strengthen international coordination</li>
                  <li>Youth engagement programs</li>
                  <li>Senior members pastoral care</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activities (placeholder) */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Project Activities</h3>
          <div className="space-y-3">
            {[1,2,3].map(id => (
              <div key={id} className="flex items-start p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-primary-100 text-primary-600 mr-3">
                  <i className="fas fa-clipboard-list"></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">Project update #{id}</p>
                  <p className="text-xs text-gray-500">Updated 2 days ago • Status: On Track</p>
                </div>
                <button className="text-primary-600 text-xs hover:underline">View</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default ProjectOfficerDashboard;
