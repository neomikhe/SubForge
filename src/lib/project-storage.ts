import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { sortByRecent, summarize, type Project, type ProjectSummary } from '../core/project';

const DB_NAME = 'subforge';
const DB_VERSION = 1;
const STORE = 'projects';

interface SubForgeDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { 'by-updated': number };
  };
}

let connection: Promise<IDBPDatabase<SubForgeDB>> | null = null;

const getDatabase = (): Promise<IDBPDatabase<SubForgeDB>> => {
  connection ??= openDB<SubForgeDB>(DB_NAME, DB_VERSION, {
    upgrade(database) {
      const store = database.createObjectStore(STORE, { keyPath: 'id' });
      store.createIndex('by-updated', 'updatedAt');
    },
  });
  return connection;
};

export const saveProject = async (project: Project): Promise<void> => {
  const database = await getDatabase();
  await database.put(STORE, project);
};

export const loadProject = async (id: string): Promise<Project | undefined> => {
  const database = await getDatabase();
  return database.get(STORE, id);
};

export const listProjects = async (): Promise<ProjectSummary[]> => {
  const database = await getDatabase();
  const projects = await database.getAll(STORE);
  return sortByRecent(projects.map(summarize));
};

export const deleteProject = async (id: string): Promise<void> => {
  const database = await getDatabase();
  await database.delete(STORE, id);
};
