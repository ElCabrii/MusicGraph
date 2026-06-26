import neo4j, { Driver, Session, Integer } from 'neo4j-driver';
import { config } from '../config.js';

let driver: Driver | null = null;

export function toInt(value: number): Integer {
  return neo4j.int(Math.trunc(value));
}

export function getDriver(): Driver {
  if (!driver) {
    driver = neo4j.driver(
      config.neo4j.uri,
      neo4j.auth.basic(config.neo4j.user, config.neo4j.password),
    );
  }
  return driver;
}

export function getSession(): Session {
  return getDriver().session();
}

export async function closeDriver(): Promise<void> {
  if (driver) {
    await driver.close();
    driver = null;
  }
}

export function nodeToObject<T extends Record<string, unknown>>(properties: T): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (neo4j.isInt(value)) {
      result[key] = value.toNumber();
    } else {
      result[key] = value;
    }
  }
  return result as T;
}
