import { Signal } from './signal.js';

import type { Component } from './component.js';

let entityId = 0;

/**
 * The entity is the container of components.
 */
export class Entity {
	/**
	 * unique id of entity
	 */
	public readonly id: number;

	private readonly _componentAddedSignal = new Signal<Component>();
	private readonly _componentRemovedSignal = new Signal<Component>();

	private readonly _componentMap = new Map<symbol, Component>();

	constructor() {
		this.id = entityId++;
	}

	/**
	 * Check if this entity has a component by name.
	 * @param componentName
	 */
	hasComponent(componentName: symbol): boolean {
		return this._componentMap.has(componentName);
	}

	/**
	 * Get a component of this entity by name.
	 * @param componentName
	 */
	getComponent<T extends Component>(componentName: symbol): T | undefined {
		const component = this._componentMap.get(componentName);
		if (typeof component !== 'undefined') {
			return component as T;
		}
		return undefined;
	}

	/**
	 * Add a component to this entity.
	 * @param component
	 */
	addComponent(component: Component): Entity {
		this._componentMap.set(component.name, component);
		this._componentAddedSignal.dispatch(component);
		return this;
	}

	/**
	 * Remove a component from this entity by name.
	 * @param componentName
	 */
	removeComponent(componentName: symbol): Entity {
		const component = this._componentMap.get(componentName);
		if (typeof component !== 'undefined') {
			this._componentMap.delete(componentName);
			this._componentRemovedSignal.dispatch(component);
		}
		return this;
	}

	/**
	 * Signal dispatched when a component is added
	 * Call the cleanup function returned by `add` when done listening.
	 */
	get componentAdded(): Signal<Component> {
		return this._componentAddedSignal;
	}

	/**
	 * Signal dispatched when a component is removed
	 * Call the cleanup function returned by `add` when done listening.
	 */
	get componentRemoved(): Signal<Component> {
		return this._componentRemovedSignal;
	}
}
