import { useCallback, useEffect, useState } from 'react'
import type { Reservation } from '../../types'
import {
  createReservation as createReservationRequest,
  deleteReservation,
  fetchReservations,
  updateReservation as updateReservationRequest,
} from './reservationApi'

export type ReservationDraft = Omit<Reservation, 'id'>

export type ReservationMutationResult =
  | { ok: true }
  | { ok: false; message: string }

export type ReservationStatus = 'loading' | 'ready' | 'error'

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Varauksen käsittely epäonnistui.'
}

export function useReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [status, setStatus] = useState<ReservationStatus>('loading')
  const [loadError, setLoadError] = useState('')

  const load = useCallback(async () => {
    try {
      const loadedReservations = await fetchReservations()
      setReservations(loadedReservations)
      setLoadError('')
      setStatus('ready')
    } catch (error) {
      setLoadError(getErrorMessage(error))
      setStatus('error')
    }
  }, [])

  const reload = useCallback(async () => {
    setStatus('loading')
    setLoadError('')
    await load()
  }, [load])

  useEffect(() => {
    let active = true
    fetchReservations().then((loadedReservations) => {
      if (!active) return
      setReservations(loadedReservations)
      setLoadError('')
      setStatus('ready')
    }).catch((error: unknown) => {
      if (!active) return
      setLoadError(getErrorMessage(error))
      setStatus('error')
    })

    return () => {
      active = false
    }
  }, [])

  const createReservation = async (
    draft: ReservationDraft,
  ): Promise<ReservationMutationResult> => {
    try {
      const reservation = await createReservationRequest(draft)
      setReservations((current) => [...current, reservation])
      return { ok: true }
    } catch (error) {
      return { ok: false, message: getErrorMessage(error) }
    }
  }

  const updateReservation = async (
    reservationId: number,
    draft: ReservationDraft,
  ): Promise<ReservationMutationResult> => {
    try {
      const updatedReservation = await updateReservationRequest(reservationId, draft)
      setReservations((current) =>
        current.map((reservation) =>
          reservation.id === reservationId ? updatedReservation : reservation,
        ),
      )
      return { ok: true }
    } catch (error) {
      return { ok: false, message: getErrorMessage(error) }
    }
  }

  const cancelReservation = async (
    reservationId: number,
  ): Promise<ReservationMutationResult> => {
    try {
      await deleteReservation(reservationId)
      setReservations((current) =>
        current.filter((reservation) => reservation.id !== reservationId),
      )
      return { ok: true }
    } catch (error) {
      return { ok: false, message: getErrorMessage(error) }
    }
  }

  return {
    reservations,
    status,
    loadError,
    reload,
    createReservation,
    updateReservation,
    cancelReservation,
  }
}
