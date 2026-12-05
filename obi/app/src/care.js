export const categories = {
  visit: 'Vet', vaccination: 'Vaccination', collection: 'Parasite', administration: 'Parasite',
  membership: 'Membership', food: 'Food', weighing: 'Weight', homecoming: 'Homecoming',
};
export const statuses = {completed: 'Completed', planned: 'Planned', cancelled: 'Cancelled'};

export function eventsForDay(data, date) {
  return data.events.filter(record => record.value.date === date)
    .map(record => ({...record.value, id: record.id}))
    .sort((a,b) => (a.time || '').localeCompare(b.time || ''));
}
