package net.hfl.panel.service;

import net.hfl.panel.api.dto.*;
import net.hfl.panel.domain.entity.HypervisorNode;
import net.hfl.panel.domain.entity.VirtualMachine;
import net.hfl.panel.domain.repository.HypervisorNodeRepository;
import net.hfl.panel.domain.repository.VirtualMachineRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class VirtualMachineService {

    private final VirtualMachineRepository vmRepository;
    private final HypervisorNodeRepository nodeRepository;
    private final HypervisorClientService hypervisorClient;
    private final AuditService auditService;

    public VirtualMachineService(VirtualMachineRepository vmRepository,
                                  HypervisorNodeRepository nodeRepository,
                                  HypervisorClientService hypervisorClient,
                                  AuditService auditService) {
        this.vmRepository = vmRepository;
        this.nodeRepository = nodeRepository;
        this.hypervisorClient = hypervisorClient;
        this.auditService = auditService;
    }

    @Transactional
    public VmResponse createVm(VmCreateRequest request, UUID organizationId, UUID userId) {
        HypervisorNode node;
        if (request.nodeId() != null) {
            node = nodeRepository.findById(request.nodeId())
                    .orElseThrow(() -> new IllegalArgumentException("Node not found"));
        } else {
            node = nodeRepository.findLeastLoadedNodes().stream()
                    .findFirst()
                    .orElseThrow(() -> new IllegalStateException("No available nodes"));
        }

        VirtualMachine vm = VirtualMachine.builder()
                .name(request.name())
                .hostname(request.hostname() != null ? request.hostname() : request.name().toLowerCase().replaceAll("[^a-z0-9-]", "-"))
                .osType(request.osType())
                .osVersion(request.osVersion())
                .cpuCores(request.cpuCores())
                .memoryMb(request.memoryMb())
                .diskGb(request.diskGb())
                .diskFormat(request.diskFormat() != null ? request.diskFormat() : "qcow2")
                .node(node)
                .isoPath(request.isoPath())
                .bootOrder(request.bootOrder() != null ? request.bootOrder() : "hd,cdrom")
                .status(VirtualMachine.VmStatus.CREATING)
                .build();

        vm = vmRepository.save(vm);

        // Send creation command to hypervisor daemon
        hypervisorClient.createVm(node, vm);

        auditService.log(userId, "vm.create", "virtual_machine", vm.getId().toString(), null, null);

        return toResponse(vm);
    }

    public Page<VmResponse> listVms(UUID organizationId, Pageable pageable) {
        return vmRepository.findByOrganizationId(organizationId, pageable)
                .map(this::toResponse);
    }

    public VmResponse getVm(UUID vmId) {
        VirtualMachine vm = vmRepository.findById(vmId)
                .orElseThrow(() -> new IllegalArgumentException("VM not found"));
        return toResponse(vm);
    }

    @Transactional
    public VmResponse startVm(UUID vmId, UUID userId) {
        VirtualMachine vm = vmRepository.findById(vmId)
                .orElseThrow(() -> new IllegalArgumentException("VM not found"));

        if (vm.getStatus() != VirtualMachine.VmStatus.STOPPED) {
            throw new IllegalStateException("VM must be stopped to start");
        }

        vm.setStatus(VirtualMachine.VmStatus.STARTING);
        vm = vmRepository.save(vm);

        hypervisorClient.startVm(vm.getNode(), vm);

        auditService.log(userId, "vm.start", "virtual_machine", vmId.toString(), null, null);
        return toResponse(vm);
    }

    @Transactional
    public VmResponse stopVm(UUID vmId, UUID userId, boolean force) {
        VirtualMachine vm = vmRepository.findById(vmId)
                .orElseThrow(() -> new IllegalArgumentException("VM not found"));

        if (vm.getStatus() != VirtualMachine.VmStatus.RUNNING) {
            throw new IllegalStateException("VM must be running to stop");
        }

        vm.setStatus(VirtualMachine.VmStatus.STOPPING);
        vm = vmRepository.save(vm);

        if (force) {
            hypervisorClient.forceStopVm(vm.getNode(), vm);
        } else {
            hypervisorClient.stopVm(vm.getNode(), vm);
        }

        auditService.log(userId, "vm.stop", "virtual_machine", vmId.toString(), null, null);
        return toResponse(vm);
    }

    @Transactional
    public void deleteVm(UUID vmId, UUID userId) {
        VirtualMachine vm = vmRepository.findById(vmId)
                .orElseThrow(() -> new IllegalArgumentException("VM not found"));

        vm.setStatus(VirtualMachine.VmStatus.DELETING);
        vmRepository.save(vm);

        hypervisorClient.deleteVm(vm.getNode(), vm);

        auditService.log(userId, "vm.delete", "virtual_machine", vmId.toString(), null, null);
    }

    @Transactional
    public VmResponse createSnapshot(UUID vmId, String name, String description, UUID userId) {
        VirtualMachine vm = vmRepository.findById(vmId)
                .orElseThrow(() -> new IllegalArgumentException("VM not found"));

        hypervisorClient.createSnapshot(vm.getNode(), vm, name);

        auditService.log(userId, "vm.snapshot.create", "virtual_machine", vmId.toString(), null, null);
        return toResponse(vm);
    }

    @Transactional
    public VmResponse migrateVm(UUID vmId, UUID targetNodeId, boolean live, UUID userId) {
        VirtualMachine vm = vmRepository.findById(vmId)
                .orElseThrow(() -> new IllegalArgumentException("VM not found"));
        HypervisorNode targetNode = nodeRepository.findById(targetNodeId)
                .orElseThrow(() -> new IllegalArgumentException("Target node not found"));

        vm.setStatus(VirtualMachine.VmStatus.MIGRATING);
        vmRepository.save(vm);

        hypervisorClient.migrateVm(vm.getNode(), targetNode, vm, live);

        auditService.log(userId, "vm.migrate", "virtual_machine", vmId.toString(), null, null);
        return toResponse(vm);
    }

    private VmResponse toResponse(VirtualMachine vm) {
        return new VmResponse(
                vm.getId(),
                vm.getName(),
                vm.getHostname(),
                vm.getStatus().name(),
                vm.getOsType(),
                vm.getOsVersion(),
                vm.getCpuCores(),
                vm.getMemoryMb(),
                vm.getDiskGb(),
                vm.getDiskFormat(),
                vm.getIpAddress(),
                vm.getIpv6Address(),
                vm.getNode() != null ? vm.getNode().getId() : null,
                vm.getNode() != null ? vm.getNode().getName() : null,
                vm.getOrganization() != null ? vm.getOrganization().getId() : null,
                vm.getVncPort(),
                vm.getMetadata(),
                vm.getCreatedAt(),
                vm.getUpdatedAt()
        );
    }
}
