import { Component } from 'react'
import { tvOffBootLoader } from '../bootLoader.js'
import ErrorMessage from './ErrorMessage.jsx'

// Якщо React падає під час рендеру (напр., API повернув дані неочікуваної форми),
// без цього сторінка лишилася б порожньою, а спіраль крутилася б вічно.
export default class AppErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch() {
    tvOffBootLoader()
  }

  render() {
    if (this.state.error) return <ErrorMessage error={this.state.error} />
    return this.props.children
  }
}
